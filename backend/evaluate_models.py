"""
@file evaluate_models.py
@brief Comprehensive Model Evaluation for Smart Agriculture Dashboard
---------------------------------------------------------------------
Features     : Feature Consistency Alignment, Optimized LSTM Training Loops,
               Prophet Integration, and Firebase Sync Operations.
"""

import pandas as pd
import numpy as np
import firebase_admin
from firebase_admin import credentials, db
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from xgboost import XGBRegressor
from sklearn.metrics import mean_squared_error
from sklearn.preprocessing import MinMaxScaler
from prophet import Prophet 
import json
import os
from datetime import datetime, timedelta

# --- DEPRECATION WARNING RESOLUTION FOR TENSORFLOW GATE ---
import tensorflow as tf
from keras.models import Sequential
from keras.layers import LSTM, Dense

# --- 1. FIREBASE ADMINISTRATIVE SETUP CONFIGURATION ---
SERVICE_ACCOUNT_PATH = "serviceAccountKey.json" 
DATABASE_URL = "https://smart-farming-c51-default-rtdb.firebaseio.com/"
LOCAL_DATA_FILE = "converted_smart_farming_data.json"

try:
    firebase_admin.get_app()
except ValueError:
    try:
        cred = credentials.Certificate(SERVICE_ACCOUNT_PATH)
        firebase_admin.initialize_app(cred, {'databaseURL': DATABASE_URL})
    except Exception as e:
        print(f"FATAL ERROR ON FIREBASE INITIALIZATION: {e}")
        exit()

# --- 2. DATA UTILITIES AND FIREBASE RECORD PIPELINE SYNCHRONIZATION ---

def get_last_timestamp_from_local(data_list):
    """Scan local storage logs to extract the absolute latest datetime anchor node."""
    if not data_list:
        return None
    
    latest_dt = None
    for record in data_list:
        dt_str = f"{record.get('date')} {record.get('time')}"
        try:
            current_dt = datetime.strptime(dt_str, '%d %B %Y %H:%M') 
            if latest_dt is None or current_dt > latest_dt:
                latest_dt = current_dt
        except Exception:
            continue
            
    if latest_dt:
        # Increment by 1 second to clear overlap duplicate anomalies on fetching boundaries
        return latest_dt + timedelta(seconds=1) 
    return None

def fetch_new_data_from_firebase(last_local_dt):
    """Pull real-time registry payloads directly from the root 'data' node stream."""
    LIMIT_COUNT = 5000 
    print(f"\n--- Checking for incoming records on Firebase NODE 'data' (Limit {LIMIT_COUNT} records) ---")
    try:
        ref = db.reference('data') 
        raw_data = ref.order_by_key().limit_to_last(LIMIT_COUNT).get() 
        
        if not raw_data:
            return []

        new_records = []
        if isinstance(raw_data, dict):
            values_to_process = raw_data.values()
        elif isinstance(raw_data, list):
            values_to_process = [r for r in raw_data if r is not None]
        else:
            return []

        required_minimal_fields = ['date', 'time']

        for record in values_to_process:
            if not isinstance(record, dict) or not record:
                continue 

            if all(field in record for field in required_minimal_fields):
                dt_str = f"{record.get('date')} {record.get('time')}"
                try:
                    record_dt = datetime.strptime(dt_str, '%d %B %Y %H:%M')
                except ValueError:
                    continue

                if last_local_dt is None or record_dt > last_local_dt:
                    record_copy = record.copy()
                    if 'id' in record_copy:
                        del record_copy['id']
                    new_records.append(record_copy)
        
        print(f"Fetched {len(new_records)} incoming new records from Firebase.")
        return new_records
    except Exception as e:
        print(f"FATAL ERROR during active Firebase extraction routine loops: {e}")
        return []

def load_or_sync_data():
    """Load local logs, sync with active Firebase clusters, and structure clean dataframes."""
    local_data = []
    if os.path.exists(LOCAL_DATA_FILE):
        with open(LOCAL_DATA_FILE, 'r') as f:
            try:
                local_data = json.load(f)
                if isinstance(local_data, dict):
                    local_data = list(local_data.values())
            except Exception as e:
                print(f"WARNING: Local storage JSON file corrupted. Resetting registry stream. Error: {e}")
                local_data = []
            
    last_local_dt = get_last_timestamp_from_local(local_data)
    new_data = fetch_new_data_from_firebase(last_local_dt)
    df = pd.DataFrame(local_data)
    
    if new_data:
        df_new = pd.DataFrame(new_data)
        df = pd.concat([df, df_new], ignore_index=True)
        
        df['dt_key'] = df['date'] + ' ' + df['time'] + df['plot1'].astype(str) + df['plot2'].astype(str)
        df = df.drop_duplicates(subset=['dt_key']).drop(columns=['dt_key'])
        
        df['timestamp_temp'] = pd.to_datetime(df['date'] + ' ' + df['time'], format='%d %B %Y %H:%M', errors='coerce')
        df = df.sort_values('timestamp_temp').drop(columns=['timestamp_temp'])
        
        updated_data_list = df.to_dict('records')
        with open(LOCAL_DATA_FILE, 'w') as f:
            json.dump(updated_data_list, f, indent=4)
            
        print(f"Local storage file {LOCAL_DATA_FILE} successfully compiled with {len(df)} entries.")
    elif not df.empty:
        print(f"Local storage file {LOCAL_DATA_FILE} is up-to-date. Utilizing existing {len(df)} records.")
    else:
        print("ERROR: High-level database pipeline contains no processing target records.")
        return pd.DataFrame()
        
    numeric_cols = ['temperature', 'humidity', 'plot1', 'plot2']
    missing_cols = [col for col in numeric_cols if col not in df.columns]
    if missing_cols:
        print(f"WARNING: Required sensor matrix arrays {missing_cols} missing. Filling up with NaN indices.")
        for col in missing_cols:
             df[col] = np.nan
    
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors='coerce') 
    
    df['timestamp'] = pd.to_datetime(df['date'] + ' ' + df['time'], format='%d %B %Y %H:%M', errors='coerce')
    df = df.set_index('timestamp').sort_index()
    df = df.drop(columns=['date', 'time'], errors='ignore') 
        
    # --- RIGID FEATURE ENGINEERING FRAMEWORK NODES ---
    df['plot1_prev_1'] = df['plot1'].shift(1)
    df['plot2_prev_1'] = df['plot2'].shift(1) 
    df['plot1_prev_8'] = df['plot1'].shift(8)
    df['plot2_prev_8'] = df['plot2'].shift(8)
    df['plot1_prev_16'] = df['plot1'].shift(16)
    df['plot2_prev_16'] = df['plot2'].shift(16)
    df['hour_sin'] = np.sin(2 * np.pi * df.index.hour / 24)
    
    df = df.dropna()
    print(f"Engineered dataset structured and cleaned. Total active rows ready for modeling: {len(df)}")
    return df

# --- 3. SEQUENCE CREATION & TAIL DISCOVERY ASSIGNMENT ---

def create_sequences(X, y, time_steps):
    """Transform structured tabular matrices into a 3D tensor format for LSTM layers."""
    Xs, ys = [], []
    for i in range(len(X) - time_steps):
        Xs.append(X.iloc[i:(i + time_steps)].values)
        ys.append(y.iloc[i + time_steps])
    return np.array(Xs), np.array(ys)

def check_dataframe_tail(df, num_rows=5):
    """Display the final indexed processing matrices to verify alignment boundaries."""
    print(f"\n--- Verifying Final {num_rows} Loaded Dataset Matrix Boundaries ---")
    if df.empty:
        print("DataFrame empty; no validation rows mapped.")
        return
    cols_to_show = ['plot1', 'plot2', 'temperature', 'plot1_prev_16', 'hour_sin']
    print(df[cols_to_show].tail(num_rows).to_string())

# --- 4. Pelatihan Dan Evaluasi Model Lengkap ---

def evaluate_models_for_target(df, target_column):
    """Train and benchmark Linear Regression, Prophet, and Deep Learning LSTM layers."""
    print(f"\n=======================================================")
    print(f"       MODEL EVALUATION METRIC LOGS: {target_column.upper()}")
    print(f"=======================================================")
    
    results = {}
    test_size = 0.1  # Fixed 10% validation holdout for academic thesis tracking
    
    # ------------------ 1. REGRESSION MODELS (RF, XGB) ------------------
    print("\n--- Compiling Regression Frameworks ---")
    
    if target_column == 'plot1':
        features = df[['temperature', 'humidity', 'plot1_prev_1', 'plot1_prev_8', 'plot1_prev_16', 'hour_sin', 'plot2']]
    else:
        features = df[['temperature', 'humidity', 'plot2_prev_1', 'plot2_prev_8', 'plot2_prev_16', 'hour_sin', 'plot1']]
    
    features = features.drop(columns=[c for c in ['plot1', 'plot2'] if c == target_column], errors='ignore')
    target = df[target_column]
    
    X_train, X_test, y_train, y_test = train_test_split(features, target, test_size=test_size, random_state=42, shuffle=False) 
    
    # Random Forest Regressor Model Definition
    rf_model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
    rf_model.fit(X_train, y_train)
    rf_mse = mean_squared_error(y_test, rf_model.predict(X_test))
    results['Random Forest'] = (rf_model, rf_mse)
    print(f"1. Random Forest MSE: {rf_mse:.3f}")

    # XGBoost Regressor Model Definition
    xgb_model = XGBRegressor(n_estimators=100, learning_rate=0.1, max_depth=5, random_state=42, objective='reg:squarederror', n_jobs=-1)
    xgb_model.fit(X_train, y_train)
    xgb_mse = mean_squared_error(y_test, xgb_model.predict(X_test))
    results['XGBoost'] = (xgb_model, xgb_mse)
    print(f"2. XGBoost MSE: {xgb_mse:.3f}")

    # ------------------ 2. TIME-SERIES PROPHET MODEL ------------------
    print("\n--- Compiling Prophet Structural Layers ---")
    prophet_df = df.reset_index().rename(columns={'timestamp': 'ds', target_column: 'y'})
    
    train_size = int(len(prophet_df) * (1 - test_size))
    prophet_train = prophet_df.iloc[:train_size]
    prophet_test = prophet_df.iloc[train_size:]
    
    prophet_cols = [col for col in prophet_train.columns if col not in ['ds', 'y']] 
    
    m = Prophet(daily_seasonality=True, interval_width=0.95)
    for col in prophet_cols:
        if col != 'plot1' and col != 'plot2': 
             m.add_regressor(col)
        
    m.fit(prophet_train)
    future = prophet_test.drop(columns=['y'])
    prophet_pred = m.predict(future)
    
    prophet_mse = mean_squared_error(prophet_test['y'], prophet_pred['yhat'])
    results['Prophet'] = (m, prophet_mse)
    print(f"3. Prophet MSE: {prophet_mse:.3f}")

    # ------------------ 3. DEEP LEARNING LSTM MODEL ------------------
    print("\n--- Compiling Deep Learning LSTM Recurrent Layers ---")
    
    # Standardize normalization metrics across all operational nodes
    scaler = MinMaxScaler()
    df_scaled = pd.DataFrame(scaler.fit_transform(df), columns=df.columns, index=df.index)
    
    # FIX: Aligned features matching the regression frameworks exactly (including lag 8)
    if target_column == 'plot1':
        lstm_features = df_scaled[['temperature', 'humidity', 'plot1_prev_1', 'plot1_prev_8', 'plot1_prev_16', 'hour_sin', 'plot2']]
    else:
        lstm_features = df_scaled[['temperature', 'humidity', 'plot2_prev_1', 'plot2_prev_8', 'plot2_prev_16', 'hour_sin', 'plot1']]
    
    lstm_features = lstm_features.drop(columns=[c for c in ['plot1', 'plot2'] if c == target_column], errors='ignore')

    lstm_target_scaler = MinMaxScaler()
    lstm_target_scaled = lstm_target_scaler.fit_transform(df[[target_column]])

    TIME_STEPS = 16 
    X_lstm, y_lstm = create_sequences(lstm_features, pd.Series(lstm_target_scaled.flatten(), index=df.index), TIME_STEPS)
    
    X_train_lstm, X_test_lstm, y_train_lstm, y_test_lstm = train_test_split(X_lstm, y_lstm, test_size=test_size, shuffle=False)
    
    # Model Network Topology Setup
    lstm_model = Sequential([
        LSTM(64, activation='relu', input_shape=(X_train_lstm.shape[1], X_train_lstm.shape[2])),
        Dense(1)
    ])
    lstm_model.compile(optimizer='adam', loss='mse')
    
    # OPTIMIZATION: Increased iterations from 10 to 50 epochs to guarantee layer training convergence
    lstm_model.fit(X_train_lstm, y_train_lstm, epochs=50, batch_size=32, validation_data=(X_test_lstm, y_test_lstm), verbose=0)
    
    lstm_pred_scaled = lstm_model.predict(X_test_lstm, verbose=0)
    lstm_pred = lstm_target_scaler.inverse_transform(lstm_pred_scaled)
    y_test_original = lstm_target_scaler.inverse_transform(y_test_lstm.reshape(-1, 1))

    lstm_mse = mean_squared_error(y_test_original, lstm_pred)
    results['LSTM'] = (lstm_model, lstm_mse)
    print(f"4. LSTM MSE: {lstm_mse:.3f}")
    
    # ------------------ CONCLUSION SUMMARY GENERATOR ------------------
    print("-------------------------------------------------------")
    best_model_name = min(results, key=lambda k: results[k][1])
    best_model, best_mse = results[best_model_name]
    rmse = np.sqrt(best_mse)
    
    print(f"SUMMARY EVALUATION: {best_model_name} identified as the optimal forecasting framework model.")
    print(f"RMSE Metric Yield = ±{rmse:.2f}%")
    
    return best_model, best_mse, best_model_name

# --- 5. RUNTIME INITIALIZATION ENTRYPOINT ---
if __name__ == "__main__":
    df = load_or_sync_data() 
    if not df.empty:
        check_dataframe_tail(df, num_rows=5)
        print("\n--- Starting Comparative Analysis Benchmark Pipeline Loops ---")
        
        # Benchmarking Routine for Plot 1 Sector
        model_p1, mse_p1, name_p1 = evaluate_models_for_target(df, 'plot1')
        
        # Benchmarking Routine for Plot 2 Sector
        model_p2, mse_p2, name_p2 = evaluate_models_for_target(df, 'plot2')
        
        print("\n=======================================================")
        print("COMPREHENSIVE FORECASTING MODEL EVALUATION COMPLETED.")
        print(f"Selected Plot 1 Core Framework: {name_p1} (RMSE: ±{np.sqrt(mse_p1):.2f}%)")
        print(f"Selected Plot 2 Core Framework: {name_p2} (RMSE: ±{np.sqrt(mse_p2):.2f}%)")
        print("=======================================================")
    else:
        print("Pipeline termination due to invalid data registry arrays.")