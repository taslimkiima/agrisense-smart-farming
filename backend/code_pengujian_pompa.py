"""
=============================================================================
Project     : Smart Farming Monitoring and Control System
File        : automation_scheduler.py
Version     : 1.4-TEST2-FIX
=============================================================================
Changelog v1.4-TEST2-FIX:
  [FIX-10] Prediction trigger now only activates when moisture is below
           THRESHOLD_WATERING_OFF (75%). Prevents ON/OFF loop when moisture
           is already high but prediction is low.
=============================================================================

PANDUAN TESTING:
================
Skenario 4  : MOCK_HOUR=7,  MOCK_PLOT1=44, MOCK_PLOT2=43, MOCK_PRED1=41, MOCK_PRED2=40
Skenario 5  : MOCK_HOUR=17, MOCK_PLOT1=43, MOCK_PLOT2=42, MOCK_PRED1=40, MOCK_PRED2=39
Skenario 6  : MOCK_HOUR=7,  MOCK_PLOT1=48, MOCK_PLOT2=47, MOCK_PRED1=43, MOCK_PRED2=42
Skenario 7  : MOCK_HOUR=17, MOCK_PLOT1=47, MOCK_PLOT2=46, MOCK_PRED1=42, MOCK_PRED2=41
Skenario 8  : MOCK_HOUR=13, MOCK_PLOT1=46, MOCK_PLOT2=45, MOCK_PRED1=44, MOCK_PRED2=43
Skenario 9  : MOCK_HOUR=21, MOCK_PLOT1=55, MOCK_PLOT2=54, MOCK_PRED1=50, MOCK_PRED2=49
Skenario 11 : MOCK_HOUR=7,  MOCK_PLOT1=47, MOCK_PLOT2=46, MOCK_PRED1=48, MOCK_PRED2=47
Skenario 12 : MOCK_HOUR=8,  MOCK_PLOT1=85, MOCK_PLOT2=84, MOCK_PRED1=82, MOCK_PRED2=81

Setelah selesai testing set:
  TESTING_MODE    = False
  MOCK_MONITORING = False
=============================================================================
"""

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

THRESHOLD_EMERGENCY    = 40
THRESHOLD_WATERING_ON  = 45
THRESHOLD_WATERING_OFF = 75
CLOUDY_COVER_THRESHOLD = 75
CLOUDY_HOURS_MIN       = 3
WEATHER_CHECK_INTERVAL = 600
MAIN_LOOP_INTERVAL     = 3

# Morning and evening watering windows
MORNING_START = 6
MORNING_END   = 9
EVENING_START = 16
EVENING_END   = 19

# =============================================================================
# [TEST-1] TIME SIMULATION
# Set TESTING_MODE = False sebelum demo/production
# =============================================================================
TESTING_MODE = True
MOCK_HOUR    = 8   # <-- GANTI sesuai skenario

# =============================================================================
# [TEST-2] SENSOR VALUE SIMULATION
# Set MOCK_MONITORING = False sebelum demo/production
# =============================================================================
MOCK_MONITORING = True
MOCK_PLOT1      = 85    # <-- GANTI nilai kelembaban Plot 1
MOCK_PLOT2      = 84    # <-- GANTI nilai kelembaban Plot 2
MOCK_PRED1      = 82    # <-- GANTI nilai prediksi minimum Plot 1
MOCK_PRED2      = 81    # <-- GANTI nilai prediksi minimum Plot 2

# =============================================================================
# SECTION 2: LOGGING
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
    try:
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
        logger.info("[Firebase] Admin SDK initialized successfully.")
    except Exception as e:
        logger.error(f"[Firebase] Initialization failed: {e}")
        exit()

# =============================================================================
# SECTION 4: WEATHER DECISION ENGINE
# =============================================================================

def get_weather_decision() -> bool:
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
            'cloudy_hours': cloudy_hours,
            'last_update':  datetime.now().strftime("%H:%M")
        })

        logger.info(
            f"[Weather] Cloud cover: {current['cloud_cover']}% | "
            f"Cloudy hours today: {cloudy_hours} | "
            f"Lamp condition met: {cloudy_hours >= CLOUDY_HOURS_MIN}"
        )
        return cloudy_hours >= CLOUDY_HOURS_MIN

    except Exception as e:
        logger.warning(f"[Weather] API request failed: {e}. Defaulting to False.")
        return False

# =============================================================================
# SECTION 5: UTILITY FUNCTIONS
# =============================================================================

def safe_float(value, default: float = 100.0) -> float:
    if value is None:
        return default
    try:
        return float(value)
    except (ValueError, TypeError):
        return default


def parse_time_str(time_str: str) -> tuple:
    try:
        parts = time_str.strip().split(':')
        return int(parts[0]), int(parts[1])
    except Exception:
        return 0, 0


def is_within_time_window(time_on: str, time_off: str) -> bool:
    now     = datetime.now()
    on_h,  on_m  = parse_time_str(time_on)
    off_h, off_m = parse_time_str(time_off)

    on_minutes  = on_h  * 60 + on_m
    off_minutes = off_h * 60 + off_m
    now_minutes = now.hour * 60 + now.minute

    if on_minutes > off_minutes:
        return now_minutes >= on_minutes or now_minutes < off_minutes
    else:
        return on_minutes <= now_minutes < off_minutes


def is_watering_time() -> bool:
    """
    [TEST-1] Uses MOCK_HOUR if TESTING_MODE is True.
    Morning: 06:00 - 09:00
    Evening: 16:00 - 19:00
    """
    if TESTING_MODE:
        current_hour = MOCK_HOUR
        logger.info(
            f"[TEST] MOCK_HOUR={MOCK_HOUR} | "
            f"MOCK_PLOT1={MOCK_PLOT1}% | MOCK_PLOT2={MOCK_PLOT2}% | "
            f"MOCK_PRED1={MOCK_PRED1}% | MOCK_PRED2={MOCK_PRED2}%"
        )
    else:
        current_hour = datetime.now().hour

    in_morning = MORNING_START <= current_hour < MORNING_END
    in_evening = EVENING_START <= current_hour < EVENING_END
    return in_morning or in_evening


def get_ml_prediction_min(plot: str) -> float:
    """
    [TEST-2] Returns mock prediction value if MOCK_MONITORING is True.
    """
    if MOCK_MONITORING:
        return float(MOCK_PRED1) if plot == 'plot1' else float(MOCK_PRED2)

    try:
        key = 'predicted_sm_4h' if plot == 'plot1' else 'predicted_sm_plot2_4h'
        prediction = db.reference('latest_prediction').get() or {}
        return safe_float(prediction.get(key), default=100.0)
    except Exception as e:
        logger.warning(f"[Prediction] Failed to read {plot} prediction: {e}")
        return 100.0

# =============================================================================
# SECTION 6: IRRIGATION DECISION LOGIC
# =============================================================================

def should_irrigate(moisture: float, pred_min: float, pump_active: bool) -> tuple:
    """
    Determines whether irrigation should be activated or deactivated.

    [FIX-10] Prediction trigger only activates when moisture is below
             THRESHOLD_WATERING_OFF to prevent ON/OFF loop when moisture
             is already high but prediction is low.

    Returns:
        (action, reason) where action is True=ON, False=OFF, None=no change
    """
    # Deactivate if moisture is already high enough
    if moisture >= THRESHOLD_WATERING_OFF and pump_active:
        return False, f"Moisture: {moisture:.1f}% >= {THRESHOLD_WATERING_OFF}%"

    # Do not activate if already on
    if pump_active:
        return None, "Already active"

    # Emergency: activate regardless of time
    if moisture <= THRESHOLD_EMERGENCY:
        return True, f"EMERGENCY | Moisture: {moisture:.1f}% <= {THRESHOLD_EMERGENCY}%"

    # Normal: activate if moisture below threshold
    if moisture <= THRESHOLD_WATERING_ON:
        return True, f"Normal | Moisture: {moisture:.1f}% <= {THRESHOLD_WATERING_ON}%"

    # [FIX-10] Predictive: only if moisture is not already near-full
    # Prevents trigger when moisture=100% but pred_min=41%
    if pred_min <= THRESHOLD_WATERING_ON and moisture < THRESHOLD_WATERING_OFF:
        return True, f"Predictive | Pred min: {pred_min:.1f}% <= {THRESHOLD_WATERING_ON}%"

    return None, f"No action | Moisture: {moisture:.1f}% | Pred: {pred_min:.1f}%"

# =============================================================================
# SECTION 7: MAIN AUTOMATION LOGIC
# =============================================================================

def run_smart_logic():
    mode_label = f"TESTING (MOCK_HOUR={MOCK_HOUR})" if TESTING_MODE else "PRODUCTION"
    logger.info(f"[Automation] Smart Logic Engine v1.4 started. Mode: {mode_label}")

    is_cloudy_met      = False
    last_weather_check = 0

    lamp_time_on             = "18:30"
    lamp_time_off            = "21:30"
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

            # Read control state from Firebase
            control_ref = db.reference('control')
            control     = control_ref.get() or {}

            # [TEST-2] Use mock monitoring values if enabled
            if MOCK_MONITORING:
                monitoring = {
                    'plot1':       MOCK_PLOT1,
                    'plot2':       MOCK_PLOT2,
                    'temperature': 28,
                    'humidity':    75
                }
            else:
                monitoring = db.reference('monitoring').get() or {}

            auto_plot1 = control.get('auto-plot1', False)
            auto_plot2 = control.get('auto-plot2', False)
            auto_lamp  = control.get('auto-lamp',  False)

            updates          = {}
            in_watering_time = is_watering_time()

            # --- Irrigation Logic: Plot 1 ---
            if auto_plot1:
                m1         = safe_float(monitoring.get('plot1'), default=100.0)
                pred_min1  = get_ml_prediction_min('plot1')
                current_p1 = control.get('plot1', False)

                logger.info(
                    f"[Plot1] Status | Moisture: {m1:.1f}% | "
                    f"Pred min: {pred_min1:.1f}% | "
                    f"Watering time: {in_watering_time} | "
                    f"Pump active: {current_p1}"
                )

                # Emergency: activate regardless of time window
                if m1 <= THRESHOLD_EMERGENCY and not current_p1:
                    updates['plot1'] = True
                    logger.info(
                        f"[Plot1] EMERGENCY Irrigation ON | "
                        f"Moisture: {m1:.1f}% <= {THRESHOLD_EMERGENCY}%"
                    )

                # Normal/Predictive: only during watering window
                elif in_watering_time:
                    action, reason = should_irrigate(m1, pred_min1, current_p1)
                    if action is True:
                        updates['plot1'] = True
                        logger.info(f"[Plot1] Irrigation ON | {reason}")
                    elif action is False:
                        updates['plot1'] = False
                        logger.info(f"[Plot1] Irrigation OFF | {reason}")
                    else:
                        logger.info(f"[Plot1] No action | {reason}")

                # Outside watering window: turn off if active and not emergency
                elif current_p1 and m1 > THRESHOLD_EMERGENCY:
                    updates['plot1'] = False
                    logger.info(f"[Plot1] Irrigation OFF | Outside watering window")
                else:
                    logger.info(
                        f"[Plot1] No action | Outside window | "
                        f"Moisture: {m1:.1f}%"
                    )

            # --- Irrigation Logic: Plot 2 ---
            if auto_plot2:
                m2         = safe_float(monitoring.get('plot2'), default=100.0)
                pred_min2  = get_ml_prediction_min('plot2')
                current_p2 = control.get('plot2', False)

                logger.info(
                    f"[Plot2] Status | Moisture: {m2:.1f}% | "
                    f"Pred min: {pred_min2:.1f}% | "
                    f"Watering time: {in_watering_time} | "
                    f"Pump active: {current_p2}"
                )

                # Emergency: activate regardless of time window
                if m2 <= THRESHOLD_EMERGENCY and not current_p2:
                    updates['plot2'] = True
                    logger.info(
                        f"[Plot2] EMERGENCY Irrigation ON | "
                        f"Moisture: {m2:.1f}% <= {THRESHOLD_EMERGENCY}%"
                    )

                # Normal/Predictive: only during watering window
                elif in_watering_time:
                    action, reason = should_irrigate(m2, pred_min2, current_p2)
                    if action is True:
                        updates['plot2'] = True
                        logger.info(f"[Plot2] Irrigation ON | {reason}")
                    elif action is False:
                        updates['plot2'] = False
                        logger.info(f"[Plot2] Irrigation OFF | {reason}")
                    else:
                        logger.info(f"[Plot2] No action | {reason}")

                # Outside watering window: turn off if active and not emergency
                elif current_p2 and m2 > THRESHOLD_EMERGENCY:
                    updates['plot2'] = False
                    logger.info(f"[Plot2] Irrigation OFF | Outside watering window")
                else:
                    logger.info(
                        f"[Plot2] No action | Outside window | "
                        f"Moisture: {m2:.1f}%"
                    )

            # --- Lighting Logic: LED Grow Light ---
            if auto_lamp:
                in_window    = is_within_time_window(lamp_time_on, lamp_time_off)
                target_lamp  = in_window and is_cloudy_met
                current_lamp = control.get('lamp', False)

                if current_lamp != target_lamp:
                    updates['lamp'] = target_lamp
                    status = "ON" if target_lamp else "OFF"
                    logger.info(
                        f"[Lamp] Grow light {status} | "
                        f"In window: {in_window} | Cloudy: {is_cloudy_met}"
                    )

            # Write all changes to Firebase in single batch update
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