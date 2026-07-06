"""
=============================================================================
Project     : Smart Farming Monitoring and Control System
File        : automation_scheduler.py
Version     : 1.4-TEST3
=============================================================================
Changelog v1.4-TEST3:
  [TEST-1] Added TESTING_MODE and MOCK_HOUR for time simulation
  [TEST-2] Added MOCK_MONITORING for sensor value simulation
  [TEST-3] Added MOCK_WEATHER and MOCK_CLOUDY for lamp testing
=============================================================================

PANDUAN TESTING LAMPU:
======================
Skenario 1: MOCK_CLOUDY=True,  MOCK_HOUR=19 → Lampu ON
Skenario 2: MOCK_CLOUDY=True,  MOCK_HOUR=10 → Lampu OFF (luar jadwal)
Skenario 3: MOCK_CLOUDY=False, MOCK_HOUR=19 → Lampu OFF (cerah)
Skenario 4: MOCK_CLOUDY=False, MOCK_HOUR=10 → Lampu OFF
Skenario 5: MOCK_CLOUDY=True,  MOCK_HOUR=18 → Lampu ON (batas mulai)
Skenario 6: MOCK_CLOUDY=True,  MOCK_HOUR=22 → Lampu OFF (lewat jadwal)

Setelah selesai testing set:
  TESTING_MODE  = False
  MOCK_MONITORING = False
  MOCK_WEATHER  = False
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

MORNING_START = 6
MORNING_END   = 9
EVENING_START = 16
EVENING_END   = 19

# =============================================================================
# [TEST-1] TIME SIMULATION
# =============================================================================
TESTING_MODE = True
MOCK_HOUR    = 19  # <-- GANTI sesuai skenario lampu

# =============================================================================
# [TEST-2] SENSOR VALUE SIMULATION
# =============================================================================
MOCK_MONITORING = True
MOCK_PLOT1      = 70   # nilai normal, pompa tidak perlu nyala
MOCK_PLOT2      = 70
MOCK_PRED1      = 68
MOCK_PRED2      = 67

# =============================================================================
# [TEST-3] WEATHER SIMULATION untuk testing lampu
# MOCK_CLOUDY = True  → simulasi hari mendung (≥3 jam cloud cover > 75%)
# MOCK_CLOUDY = False → simulasi hari cerah
# =============================================================================
MOCK_WEATHER = True
MOCK_CLOUDY  = True   # <-- GANTI sesuai skenario lampu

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
    """
    [TEST-3] Returns mock weather condition if MOCK_WEATHER is True.
    MOCK_CLOUDY=True  simulates cloudy day (≥3 hours cloud cover > 75%)
    MOCK_CLOUDY=False simulates clear day
    """
    if MOCK_WEATHER:
        status = "MENDUNG (≥3 jam)" if MOCK_CLOUDY else "CERAH"
        logger.info(f"[TEST] MOCK_WEATHER={status} | MOCK_HOUR={MOCK_HOUR}")
        return MOCK_CLOUDY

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
    """
    [TEST-1] Uses MOCK_HOUR if TESTING_MODE is True for lamp window check.
    """
    if TESTING_MODE:
        on_h,  on_m  = parse_time_str(time_on)
        off_h, off_m = parse_time_str(time_off)
        on_minutes   = on_h  * 60 + on_m
        off_minutes  = off_h * 60 + off_m
        now_minutes  = MOCK_HOUR * 60

        if on_minutes > off_minutes:
            result = now_minutes >= on_minutes or now_minutes < off_minutes
        else:
            result = on_minutes <= now_minutes < off_minutes

        logger.info(
            f"[TEST] Lamp window check | "
            f"MOCK_HOUR={MOCK_HOUR} | "
            f"Window={time_on}-{time_off} | "
            f"In window={result}"
        )
        return result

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
    if TESTING_MODE:
        current_hour = MOCK_HOUR
    else:
        current_hour = datetime.now().hour

    in_morning = MORNING_START <= current_hour < MORNING_END
    in_evening = EVENING_START <= current_hour < EVENING_END
    return in_morning or in_evening


def get_ml_prediction_min(plot: str) -> float:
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
    if moisture >= THRESHOLD_WATERING_OFF and pump_active:
        return False, f"Moisture: {moisture:.1f}% >= {THRESHOLD_WATERING_OFF}%"

    if pump_active:
        return None, "Already active"

    if moisture <= THRESHOLD_EMERGENCY:
        return True, f"EMERGENCY | Moisture: {moisture:.1f}% <= {THRESHOLD_EMERGENCY}%"

    if moisture <= THRESHOLD_WATERING_ON:
        return True, f"Normal | Moisture: {moisture:.1f}% <= {THRESHOLD_WATERING_ON}%"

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

            # Weather check — always run on first cycle for testing
            if now_ts - last_weather_check >= WEATHER_CHECK_INTERVAL or last_weather_check == 0:
                is_cloudy_met      = get_weather_decision()
                last_weather_check = now_ts

            # Lamp schedule refresh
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

                if m1 <= THRESHOLD_EMERGENCY and not current_p1:
                    updates['plot1'] = True
                    logger.info(f"[Plot1] EMERGENCY Irrigation ON | Moisture: {m1:.1f}%")
                elif in_watering_time:
                    action, reason = should_irrigate(m1, pred_min1, current_p1)
                    if action is True:
                        updates['plot1'] = True
                        logger.info(f"[Plot1] Irrigation ON | {reason}")
                    elif action is False:
                        updates['plot1'] = False
                        logger.info(f"[Plot1] Irrigation OFF | {reason}")
                elif current_p1 and m1 > THRESHOLD_EMERGENCY:
                    updates['plot1'] = False
                    logger.info(f"[Plot1] Irrigation OFF | Outside watering window")

            # --- Irrigation Logic: Plot 2 ---
            if auto_plot2:
                m2         = safe_float(monitoring.get('plot2'), default=100.0)
                pred_min2  = get_ml_prediction_min('plot2')
                current_p2 = control.get('plot2', False)

                if m2 <= THRESHOLD_EMERGENCY and not current_p2:
                    updates['plot2'] = True
                    logger.info(f"[Plot2] EMERGENCY Irrigation ON | Moisture: {m2:.1f}%")
                elif in_watering_time:
                    action, reason = should_irrigate(m2, pred_min2, current_p2)
                    if action is True:
                        updates['plot2'] = True
                        logger.info(f"[Plot2] Irrigation ON | {reason}")
                    elif action is False:
                        updates['plot2'] = False
                        logger.info(f"[Plot2] Irrigation OFF | {reason}")
                elif current_p2 and m2 > THRESHOLD_EMERGENCY:
                    updates['plot2'] = False
                    logger.info(f"[Plot2] Irrigation OFF | Outside watering window")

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
                        f"In window: {in_window} | "
                        f"Cloudy: {is_cloudy_met}"
                    )
                else:
                    logger.info(
                        f"[Lamp] No change | "
                        f"In window: {in_window} | "
                        f"Cloudy: {is_cloudy_met} | "
                        f"Lamp active: {current_lamp}"
                    )

            # Write all changes to Firebase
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