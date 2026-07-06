"""
=============================================================================
Project     : Smart Farming Monitoring and Control System
File        : realtime_prediction_scheduler.py
Version     : 1.3
=============================================================================

Changelog v1.3:
  [FIX-5] fetch_last_n_records() no longer requires 'id' field.
          Records are now sorted by parsed timestamp instead of numeric id,
          supporting Firebase array-indexed data without id field.
  [FIX-6] Added plot1 and plot2 validity filter (> 0) to exclude records
          where sensors were not attached to the growing medium.
=============================================================================
"""

import pandas as pd
import numpy as np
import firebase_admin
from firebase_admin import credentials, db
import joblib
from datetime import datetime, timedelta
from collections import deque
import time
import logging

# =============================================================================
# SECTION 1: CONFIGURATION
# =============================================================================

SERVICE_ACCOUNT_PATH  = "serviceAccountKey.json"
DATABASE_URL          = "https://smart-farming-c51-default-rtdb.firebaseio.com/"

MODEL_P1_FILE         = "rf_model_plot1.pkl"
MODEL_P2_FILE         = "rf_model_plot2.pkl"

LAST_N_DATA           = 17
INTERVAL_SECONDS      = 300
PREDICTION_STEPS      = 16

TARGET_P1_FEATURES = [
    'temperature', 'humidity',
    'plot1_prev_1', 'plot1_prev_8', 'plot1_prev_16',
    'hour_sin',
    'plot2'
]

TARGET_P2_FEATURES = [
    'temperature', 'humidity',
    'plot2_prev_1', 'plot2_prev_8', 'plot2_prev_16',
    'hour_sin',
    'plot1'
]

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

try:
    firebase_admin.get_app()
except ValueError:
    try:
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
        logger.info("[Firebase] Admin SDK initialized successfully.")
    except Exception as e:
        logger.error(f"[Firebase] Initialization failed: {e}")
        exit()

# =============================================================================
# SECTION 4: DATA ACQUISITION
# =============================================================================

MONTH_MAP = {
    'January': 1, 'February': 2, 'March': 3,    'April': 4,
    'May': 5,     'June': 6,     'July': 7,      'August': 8,
    'September': 9, 'October': 10, 'November': 11, 'December': 12
}

def parse_timestamp(date_str: str, time_str: str) -> pd.Timestamp:
    try:
        parts = date_str.strip().split()
        day   = int(parts[0])
        month = MONTH_MAP.get(parts[1], None)
        year  = int(parts[2])
        hour, minute = map(int, time_str.strip().split(':'))
        if month is None:
            return pd.NaT
        return pd.Timestamp(year=year, month=month, day=day, hour=hour, minute=minute)
    except Exception:
        return pd.NaT


def fetch_last_n_records(n: int = LAST_N_DATA) -> pd.DataFrame:
    """
    Retrieves the N most recent valid sensor records from Firebase /data node.

    [FIX-5] Sorting is now based on parsed timestamp instead of numeric 'id'
            field, supporting Firebase array-indexed data without id field.
    [FIX-6] Only records with plot1 > 0 and plot2 > 0 are considered valid,
            excluding records where sensors were not attached.
    """
    try:
        ref      = db.reference('data')
        raw_data = ref.get()

        if not raw_data:
            logger.warning("[DataFetch] /data node is empty.")
            return pd.DataFrame()

        # Normalize to list regardless of array or dict format
        if isinstance(raw_data, dict):
            records = list(raw_data.values())
        elif isinstance(raw_data, list):
            records = [r for r in raw_data if r]
        else:
            return pd.DataFrame()

        # [FIX-5] Filter valid records without requiring 'id' field
        # [FIX-6] Only include records with valid sensor readings (plot > 0)
        valid = [
            r for r in records
            if isinstance(r, dict)
            and 'date' in r
            and 'time' in r
            and pd.to_numeric(r.get('plot1', 0), errors='coerce') > 0
            and pd.to_numeric(r.get('plot2', 0), errors='coerce') > 0
        ]

        if not valid:
            logger.warning("[DataFetch] No valid records found with plot1 > 0 and plot2 > 0.")
            return pd.DataFrame()

        # [FIX-5] Sort by parsed timestamp instead of numeric id
        def sort_key(r):
            ts = parse_timestamp(r.get('date', ''), r.get('time', ''))
            return ts if ts is not pd.NaT else pd.Timestamp.min

        valid.sort(key=sort_key)

        # Take only the last N records after sorting
        recent = valid[-n:]

        logger.info(f"[DataFetch] Found {len(valid)} valid records. Using last {len(recent)}.")

        data_list = []
        for record in recent:
            ts = parse_timestamp(
                record.get('date', ''),
                record.get('time', '')
            )
            if ts is pd.NaT:
                continue

            row = {'timestamp': ts}
            for key in ['temperature', 'humidity', 'plot1', 'plot2']:
                row[key] = pd.to_numeric(record.get(key), errors='coerce')
            data_list.append(row)

        if not data_list:
            return pd.DataFrame()

        df = pd.DataFrame(data_list)
        df = df.set_index('timestamp').sort_index()
        return df.dropna()

    except Exception as e:
        logger.error(f"[DataFetch] Failed to retrieve historical records: {e}")
        return pd.DataFrame()

# =============================================================================
# SECTION 5: FEATURE ENGINEERING
# =============================================================================

def apply_feature_engineering(df: pd.DataFrame) -> pd.DataFrame:
    try:
        df = df.copy()
        for target in ['plot1', 'plot2']:
            df[f'{target}_prev_1']  = df[target].shift(1)
            df[f'{target}_prev_8']  = df[target].shift(8)
            df[f'{target}_prev_16'] = df[target].shift(16)

        df['hour_sin'] = np.sin(2 * np.pi * df.index.hour / 24)
        return df.dropna()

    except Exception as e:
        logger.error(f"[FeatureEng] Feature engineering failed: {e}")
        return pd.DataFrame()

# =============================================================================
# SECTION 6: ITERATIVE MULTI-STEP PREDICTION ENGINE
# =============================================================================

def run_prediction_cycle():
    logger.info("=== [Prediction] Starting multi-step prediction cycle ===")

    # Step 1: Load Models
    try:
        model_p1 = joblib.load(MODEL_P1_FILE)
        model_p2 = joblib.load(MODEL_P2_FILE)
        logger.info("[Prediction] Models loaded successfully.")
    except Exception as e:
        logger.error(f"[Prediction] Model load failed: {e}")
        return

    # Step 2: Fetch and Validate Historical Data
    df_history = fetch_last_n_records(LAST_N_DATA)
    if df_history.empty or len(df_history) < LAST_N_DATA:
        logger.warning(
            f"[Prediction] Insufficient data: {len(df_history)}/{LAST_N_DATA} records. "
            "Cycle aborted."
        )
        return

    df_features = apply_feature_engineering(df_history)
    if df_features.empty:
        logger.warning("[Prediction] Feature-engineered DataFrame is empty. Cycle aborted.")
        return

    # Step 3: Initialize State from Most Recent Record
    current_features = df_features.iloc[-1].copy()
    base_timestamp   = current_features.name

    plot1_history = deque(df_history['plot1'].values[-16:], maxlen=16)
    plot2_history = deque(df_history['plot2'].values[-16:], maxlen=16)

    # Step 4: Iterative Prediction Loop
    p1_series, p2_series = [], []
    p1_values, p2_values = [], []

    for step in range(PREDICTION_STEPS):
        prediction_time = base_timestamp + timedelta(minutes=(step + 1) * 15)

        current_features['plot1_prev_1']  = plot1_history[-1]
        current_features['plot1_prev_8']  = plot1_history[-8]  if len(plot1_history) >= 8  else plot1_history[0]
        current_features['plot1_prev_16'] = plot1_history[-16] if len(plot1_history) >= 16 else plot1_history[0]
        current_features['hour_sin']      = np.sin(2 * np.pi * prediction_time.hour / 24)

        input_p1 = current_features[TARGET_P1_FEATURES].to_frame().T
        pred_p1  = float(model_p1.predict(input_p1)[0])
        pred_p1  = max(0.0, min(100.0, pred_p1))

        current_features['plot2_prev_1']  = plot2_history[-1]
        current_features['plot2_prev_8']  = plot2_history[-8]  if len(plot2_history) >= 8  else plot2_history[0]
        current_features['plot2_prev_16'] = plot2_history[-16] if len(plot2_history) >= 16 else plot2_history[0]
        current_features['plot1']         = pred_p1

        input_p2 = current_features[TARGET_P2_FEATURES].to_frame().T
        pred_p2  = float(model_p2.predict(input_p2)[0])
        pred_p2  = max(0.0, min(100.0, pred_p2))

        p1_series.append({'time': prediction_time.strftime("%H:%M"), 'value': pred_p1})
        p2_series.append({'time': prediction_time.strftime("%H:%M"), 'value': pred_p2})
        p1_values.append(pred_p1)
        p2_values.append(pred_p2)

        plot1_history.append(pred_p1)
        plot2_history.append(pred_p2)

        current_features['plot2'] = pred_p2

        logger.info(
            f"  Step {step+1:02d} | {prediction_time.strftime('%H:%M')} | "
            f"P1={pred_p1:.2f}%  P2={pred_p2:.2f}%"
        )

    # Step 5: Compile Results
    prediction_output = {
        'metadata': {
            'base_timestamp': base_timestamp.strftime("%d %B %Y %H:%M"),
            'base_temp':      float(current_features['temperature']),
            'base_hum':       float(current_features['humidity']),
            'steps':          PREDICTION_STEPS
        },
        'plot1_series':                p1_series,
        'plot2_series':                p2_series,
        'predicted_sm_4h':             min(p1_values),
        'predicted_sm_4h_final':       p1_values[-1],
        'predicted_sm_plot2_4h':       min(p2_values),
        'predicted_sm_plot2_4h_final': p2_values[-1]
    }

    # Step 6: Push to Firebase
    try:
        db.reference('latest_prediction').set(prediction_output)
        logger.info(
            f"[Prediction] Cycle complete. "
            f"P1 min={min(p1_values):.2f}% final={p1_values[-1]:.2f}% | "
            f"P2 min={min(p2_values):.2f}% final={p2_values[-1]:.2f}%"
        )
    except Exception as e:
        logger.error(f"[Prediction] Failed to push results to Firebase: {e}")


# =============================================================================
# SECTION 7: MAIN SCHEDULER LOOP
# =============================================================================

if __name__ == "__main__":
    logger.info(
        f"[Scheduler] ML Prediction Engine started. "
        f"Cycle interval: {INTERVAL_SECONDS}s ({INTERVAL_SECONDS // 60} minutes)."
    )
    while True:
        try:
            run_prediction_cycle()
        except Exception as e:
            logger.error(f"[Scheduler] Unhandled exception in cycle: {e}")
        time.sleep(INTERVAL_SECONDS)