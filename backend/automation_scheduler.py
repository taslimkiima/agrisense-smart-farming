# =============================================================================
# Project     : Smart Farming Monitoring and Control System
# File        : automation_scheduler.py
# Description : Hybrid Automation Agent for irrigation and supplemental
#               lighting control. Reads real-time sensor telemetry and ML
#               prediction outputs from Firebase, applies threshold-based
#               decision logic, and writes actuation commands back to the
#               /control node for ESP32 consumption via Firebase polling.
#               Includes event logging to Firebase /logs node for system
#               activity traceability, with automatic duration tracking
#               consistent with the manual logging format used by the
#               web dashboard.
# Version     : 1.5
# =============================================================================

# Changelog v1.5:
#   [FIX-1] Firebase /control key naming restored to dash convention
#           (auto-plot1, auto-plot2, auto-lamp) matching original web
#           dashboard and developer database structure.
#   [FIX-2] Removed Data Bridge (dash-to-underscore sync) — no longer needed.
#   [FIX-3] Main loop interval increased from 0.5s to 3s to reduce Firebase
#           read operations from ~4320/hour to ~1200/hour.
#   [FIX-4] Removed redundant state: 'set-apply' / 'idle' writes after
#           plot/lamp actuation — ESP32 reads changes via polling directly.
#   [FIX-5] Lamp schedule time window reads time_on / time_off from
#           Firebase /settings/lamp instead of hardcoded values.
#   [ADD-1] Added write_log() function for event traceability to Firebase
#           /logs/irrigation, /logs/lamp, and /logs/weather nodes.
#   [ADD-2] Added duration_seconds calculation on deactivation events,
#           tracked via an in-memory activation timestamp dictionary,
#           consistent with the manual logging behavior implemented in
#           the React web dashboard (MonitorPage.tsx).
# =============================================================================

import firebase_admin
from firebase_admin import credentials, db
import time
import requests
from datetime import datetime
import logging

# =============================================================================
# SECTION 1: CONFIGURATION
# =============================================================================

SERVICE_ACCOUNT_PATH = "serviceAccountKey.json"
DATABASE_URL         = "https://smart-farming-c51-default-rtdb.firebaseio.com/"

WEATHER_API_URL = (
    "https://api.open-meteo.com/v1/forecast"
    "?latitude=-7.2692&longitude=112.7631"
    "&current=weather_code,cloud_cover"
    "&hourly=cloud_cover"
    "&timezone=Asia%2FBangkok"
    "&forecast_days=1"
)

THRESHOLD_WATERING_ON  = 45
THRESHOLD_WATERING_OFF = 75
CLOUDY_COVER_THRESHOLD = 75
CLOUDY_HOURS_MIN       = 3
WEATHER_CHECK_INTERVAL = 600
MAIN_LOOP_INTERVAL     = 3

# =============================================================================
# SECTION 2: LOGGING CONFIGURATION
# =============================================================================

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s'
)
logger = logging.getLogger(__name__)

# =============================================================================
# SECTION 3: FIREBASE INITIALIZATION
# =============================================================================

def initialize_firebase():
    """
    Initializes the Firebase Admin SDK with service account credentials.
    Exits the process if initialization fails to prevent silent failures.
    """
    try:
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
        logger.info("[Firebase] Admin SDK initialized successfully.")
    except Exception as e:
        logger.error(f"[Firebase] Initialization failed: {e}")
        exit()

# =============================================================================
# SECTION 4: EVENT LOG WRITER
# =============================================================================

# [ADD-2] In-memory record of the most recent activation timestamp for
# each device key (plot1, plot2, lamp). Mirrors the lastActivationTime
# object used in the React web dashboard's manual logging logic, so
# that automatic and manual events compute duration_seconds identically.
_last_activation_time: dict = {}


def write_log(
    log_type: str,
    message: str,
    detail: dict = None,
    device_key: str = None,
    is_activation: bool = None
):
    """
    Writes a timestamped event log entry to Firebase /logs/{log_type}.
    Used for system activity traceability across irrigation, lamp,
    and weather automation decisions.

    [ADD-2] When device_key and is_activation are provided, this function
    also tracks activation/deactivation pairs to compute and attach a
    duration_seconds field on deactivation events, consistent with the
    manual logging behavior on the web dashboard.

    Args:
        log_type      : Target log category — 'irrigation', 'lamp', or 'weather'
        message       : Human-readable description of the automation event
        detail        : Optional dictionary of additional structured data fields
        device_key    : Optional device identifier ('plot1', 'plot2', 'lamp')
                        used for duration tracking. Omit for weather logs.
        is_activation : True if this event turns the device ON, False if OFF.
                        Required when device_key is provided.
    """
    try:
        now = datetime.now()
        log_entry = {
            'timestamp': now.strftime("%Y-%m-%d %H:%M:%S"),
            'message':   message
        }
        if detail:
            log_entry.update(detail)

        # [ADD-2] Duration tracking for activation/deactivation pairs
        if device_key is not None and is_activation is not None:
            if is_activation:
                _last_activation_time[device_key] = now
            else:
                start_time = _last_activation_time.get(device_key)
                if start_time is not None:
                    elapsed_seconds = max(0, int((now - start_time).total_seconds()))
                    log_entry['duration_seconds'] = elapsed_seconds
                    del _last_activation_time[device_key]

        db.reference(f'logs/{log_type}').push(log_entry)
        logger.info(f"[Log] [{log_type.upper()}] {message}")
    except Exception as e:
        logger.warning(f"[Log] Failed to write log entry: {e}")

# =============================================================================
# SECTION 5: WEATHER DECISION ENGINE
# =============================================================================

def get_weather_decision() -> bool:
    """
    Queries the Open-Meteo weather API for current cloud cover data and
    determines whether supplemental lighting conditions are met.

    Decision Criterion:
        Returns True if the number of hours with cloud cover above
        CLOUDY_COVER_THRESHOLD (75%) equals or exceeds CLOUDY_HOURS_MIN (3).

    Side Effects:
        Updates Firebase /weather_status node with current conditions.
        Writes a weather check event to Firebase /logs/weather.

    Returns:
        bool: True if lighting condition is met, False otherwise.
    """
    try:
        response = requests.get(WEATHER_API_URL, timeout=5)
        response.raise_for_status()
        data = response.json()

        current      = data['current']
        hourly_cloud = data['hourly']['cloud_cover']
        cloudy_hours = sum(1 for h in hourly_cloud if h > CLOUDY_COVER_THRESHOLD)

        db.reference('weather_status').update({
            'cloud_cover':  current['cloud_cover'],
            'weather_code': current['weather_code'],
            'last_update':  datetime.now().strftime("%H:%M")
        })

        # [ADD-1] Log weather check event (no duration tracking — informational only)
        write_log(
            'weather',
            f"Weather checked: {cloudy_hours} cloudy hours today",
            {
                'cloud_cover':        current['cloud_cover'],
                'weather_code':       current['weather_code'],
                'cloudy_hours':       cloudy_hours,
                'lamp_condition_met': cloudy_hours >= CLOUDY_HOURS_MIN
            }
        )

        logger.info(
            f"[Weather] Cloud cover: {current['cloud_cover']}% | "
            f"Cloudy hours: {cloudy_hours} | "
            f"Lamp condition met: {cloudy_hours >= CLOUDY_HOURS_MIN}"
        )
        return cloudy_hours >= CLOUDY_HOURS_MIN

    except Exception as e:
        logger.warning(f"[Weather] API request failed: {e}. Defaulting to False.")
        return False

# =============================================================================
# SECTION 6: UTILITY FUNCTIONS
# =============================================================================

def safe_float(value, default: float = 100.0) -> float:
    """
    Safely converts a value to float, returning a default on failure.
    Default of 100.0 ensures irrigation does not activate on missing data.
    """
    if value is None:
        return default
    try:
        return float(value)
    except (ValueError, TypeError):
        return default


def parse_time_str(time_str: str) -> tuple:
    """
    Parses a 'HH:MM' string into (hour, minute) integer tuple.
    Returns (0, 0) on parse failure.
    """
    try:
        parts = time_str.strip().split(':')
        return int(parts[0]), int(parts[1])
    except Exception:
        return 0, 0


def is_within_time_window(time_on: str, time_off: str) -> bool:
    """
    Determines whether the current time falls within the scheduled window.
    Handles overnight windows (e.g., 18:45 ON to 06:00 OFF next day).

    Args:
        time_on  : Activation time string 'HH:MM'
        time_off : Deactivation time string 'HH:MM'

    Returns:
        bool: True if current time is within the scheduled window.
    """
    now     = datetime.now()
    on_h,   on_m  = parse_time_str(time_on)
    off_h, off_m = parse_time_str(time_off)

    on_minutes  = on_h  * 60 + on_m
    off_minutes = off_h * 60 + off_m
    now_minutes = now.hour * 60 + now.minute

    if on_minutes > off_minutes:
        return now_minutes >= on_minutes or now_minutes < off_minutes
    else:
        return on_minutes <= now_minutes < off_minutes

# =============================================================================
# SECTION 7: MAIN AUTOMATION LOGIC
# =============================================================================

def run_smart_logic():
    """
    Main automation loop. Runs continuously, polling Firebase for current
    sensor readings and control states, then applying irrigation and
    lighting decisions based on threshold and schedule logic.

    Decision Logic:
        Irrigation (Plot 1 & 2):
            - Activate   if soil moisture <= THRESHOLD_WATERING_ON  (45%)
            - Deactivate if soil moisture >= THRESHOLD_WATERING_OFF (75%)
            - Only executes when auto-plot1 / auto-plot2 is True in /control

        LED Grow Light:
            - Activate   if both weather condition AND time window are met
            - Deactivate otherwise
            - Only executes when auto-lamp is True in /control
    """
    logger.info("[Automation] Smart Logic Engine started.")

    is_cloudy_met            = False
    last_weather_check       = 0
    lamp_time_on             = "18:45"
    lamp_time_off            = "06:00"
    last_lamp_settings_check = 0
    LAMP_SETTINGS_INTERVAL   = 300

    while True:
        try:
            now_ts = time.time()

            # Weather check every 10 minutes
            if now_ts - last_weather_check >= WEATHER_CHECK_INTERVAL:
                is_cloudy_met      = get_weather_decision()
                last_weather_check = now_ts

            # Lamp schedule refresh every 5 minutes
            if now_ts - last_lamp_settings_check >= LAMP_SETTINGS_INTERVAL:
                try:
                    lamp_settings = db.reference('settings/lamp').get() or {}
                    lamp_time_on  = lamp_settings.get('time-on',  lamp_time_on)
                    lamp_time_off = lamp_settings.get('time-off', lamp_time_off)
                    last_lamp_settings_check = now_ts
                    logger.info(
                        f"[Settings] Lamp schedule: "
                        f"ON={lamp_time_on} OFF={lamp_time_off}"
                    )
                except Exception as e:
                    logger.warning(f"[Settings] Failed to read lamp schedule: {e}")

            # Read current state from Firebase
            control_ref = db.reference('control')
            control     = control_ref.get() or {}
            monitoring  = db.reference('monitoring').get() or {}

            auto_plot1 = control.get('auto-plot1', False)
            auto_plot2 = control.get('auto-plot2', False)
            auto_lamp  = control.get('auto-lamp',  False)

            updates = {}

            # --- Irrigation Logic: Plot 1 ---
            if auto_plot1:
                m1         = safe_float(monitoring.get('plot1'), default=100.0)
                current_p1 = control.get('plot1', False)

                if m1 <= THRESHOLD_WATERING_ON and not current_p1:
                    updates['plot1'] = True
                    # [ADD-1][ADD-2] Log irrigation activation with duration tracking start
                    write_log(
                        'irrigation',
                        'Plot 1 irrigation ACTIVATED',
                        {
                            'plot':      1,
                            'trigger':   'auto',
                            'moisture':  m1,
                            'threshold': THRESHOLD_WATERING_ON
                        },
                        device_key='plot1',
                        is_activation=True
                    )
                    logger.info(
                        f"[Plot1] Irrigation ON | "
                        f"Moisture: {m1:.1f}% <= {THRESHOLD_WATERING_ON}%"
                    )

                elif m1 >= THRESHOLD_WATERING_OFF and current_p1:
                    updates['plot1'] = False
                    # [ADD-1][ADD-2] Log irrigation deactivation with computed duration
                    write_log(
                        'irrigation',
                        'Plot 1 irrigation DEACTIVATED',
                        {
                            'plot':      1,
                            'trigger':   'auto',
                            'moisture':  m1,
                            'threshold': THRESHOLD_WATERING_OFF
                        },
                        device_key='plot1',
                        is_activation=False
                    )
                    logger.info(
                        f"[Plot1] Irrigation OFF | "
                        f"Moisture: {m1:.1f}% >= {THRESHOLD_WATERING_OFF}%"
                    )

            # --- Irrigation Logic: Plot 2 ---
            if auto_plot2:
                m2         = safe_float(monitoring.get('plot2'), default=100.0)
                current_p2 = control.get('plot2', False)

                if m2 <= THRESHOLD_WATERING_ON and not current_p2:
                    updates['plot2'] = True
                    # [ADD-1][ADD-2] Log irrigation activation with duration tracking start
                    write_log(
                        'irrigation',
                        'Plot 2 irrigation ACTIVATED',
                        {
                            'plot':      2,
                            'trigger':   'auto',
                            'moisture':  m2,
                            'threshold': THRESHOLD_WATERING_ON
                        },
                        device_key='plot2',
                        is_activation=True
                    )
                    logger.info(
                        f"[Plot2] Irrigation ON | "
                        f"Moisture: {m2:.1f}% <= {THRESHOLD_WATERING_ON}%"
                    )

                elif m2 >= THRESHOLD_WATERING_OFF and current_p2:
                    updates['plot2'] = False
                    # [ADD-1][ADD-2] Log irrigation deactivation with computed duration
                    write_log(
                        'irrigation',
                        'Plot 2 irrigation DEACTIVATED',
                        {
                            'plot':      2,
                            'trigger':   'auto',
                            'moisture':  m2,
                            'threshold': THRESHOLD_WATERING_OFF
                        },
                        device_key='plot2',
                        is_activation=False
                    )
                    logger.info(
                        f"[Plot2] Irrigation OFF | "
                        f"Moisture: {m2:.1f}% >= {THRESHOLD_WATERING_OFF}%"
                    )

            # --- Lighting Logic: LED Grow Light ---
            if auto_lamp:
                in_window    = is_within_time_window(lamp_time_on, lamp_time_off)
                target_lamp  = in_window and is_cloudy_met
                current_lamp = control.get('lamp', False)

                if current_lamp != target_lamp:
                    updates['lamp'] = target_lamp
                    status = "ON" if target_lamp else "OFF"
                    # [ADD-1][ADD-2] Log lamp state change with duration tracking
                    write_log(
                        'lamp',
                        f'Grow light {status}',
                        {
                            'state':            target_lamp,
                            'in_window':        in_window,
                            'cloudy_condition': is_cloudy_met
                        },
                        device_key='lamp',
                        is_activation=target_lamp
                    )
                    logger.info(
                        f"[Lamp] Grow light {status} | "
                        f"In window: {in_window} | Cloudy: {is_cloudy_met}"
                    )

            # Write changes to Firebase in single batch update
            if updates:
                control_ref.update(updates)
                logger.info(f"[Firebase] Control updated: {updates}")

        except Exception as e:
            logger.error(f"[Automation] Main loop error: {e}")

        time.sleep(MAIN_LOOP_INTERVAL)

# =============================================================================
# SECTION 8: ENTRY POINT
# =============================================================================

if __name__ == "__main__":
    initialize_firebase()
    run_smart_logic()