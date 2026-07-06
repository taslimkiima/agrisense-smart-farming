"""
Script untuk mengecek versi library yang terinstall
Jalankan: python check_versions.py
"""

import subprocess
import sys

def check_version(package_name, import_name=None):
    """Cek versi package yang terinstall."""
    if import_name is None:
        import_name = package_name
    try:
        module = __import__(import_name)
        version = getattr(module, '__version__', 'tidak ditemukan')
        return version
    except ImportError:
        return 'TIDAK TERINSTALL'

print("=" * 60)
print("PENGECEKAN VERSI LIBRARY SMART FARMING")
print("=" * 60)

# Python
print(f"\n1. Python          : {sys.version.split()[0]}")

# Firebase Admin
try:
    import firebase_admin
    print(f"2. Firebase Admin  : {firebase_admin.__version__}")
except ImportError:
    print("2. Firebase Admin  : TIDAK TERINSTALL")

# scikit-learn
try:
    import sklearn
    print(f"3. scikit-learn    : {sklearn.__version__}")
except ImportError:
    print("3. scikit-learn    : TIDAK TERINSTALL")

# XGBoost
try:
    import xgboost
    print(f"4. XGBoost         : {xgboost.__version__}")
except ImportError:
    print("4. XGBoost         : TIDAK TERINSTALL")

# TensorFlow
try:
    import tensorflow as tf
    print(f"5. TensorFlow      : {tf.__version__}")
except ImportError:
    print("5. TensorFlow      : TIDAK TERINSTALL")

# Keras
try:
    import keras
    print(f"6. Keras           : {keras.__version__}")
except ImportError:
    print("6. Keras           : TIDAK TERINSTALL")

# Prophet
try:
    from prophet import Prophet
    import prophet
    print(f"7. Prophet         : {prophet.__version__}")
except ImportError:
    print("7. Prophet         : TIDAK TERINSTALL")

# Pandas
try:
    import pandas
    print(f"8. Pandas          : {pandas.__version__}")
except ImportError:
    print("8. Pandas          : TIDAK TERINSTALL")

# NumPy
try:
    import numpy
    print(f"9. NumPy           : {numpy.__version__}")
except ImportError:
    print("9. NumPy           : TIDAK TERINSTALL")

# Joblib
try:
    import joblib
    print(f"10. Joblib         : {joblib.__version__}")
except ImportError:
    print("10. Joblib         : TIDAK TERINSTALL")

# Requests
try:
    import requests
    print(f"11. Requests       : {requests.__version__}")
except ImportError:
    print("11. Requests       : TIDAK TERINSTALL")

# Node.js dan npm (untuk frontend)
print("\n--- Frontend ---")
try:
    node_version = subprocess.check_output(
        ['node', '--version'], 
        stderr=subprocess.DEVNULL
    ).decode().strip()
    print(f"12. Node.js        : {node_version}")
except Exception:
    print("12. Node.js        : TIDAK TERINSTALL")

try:
    npm_version = subprocess.check_output(
        ['npm', '--version'], 
        stderr=subprocess.DEVNULL
    ).decode().strip()
    print(f"13. npm            : {npm_version}")
except Exception:
    print("13. npm            : TIDAK TERINSTALL")

print("\n" + "=" * 60)
print("Pengecekan selesai!")
print("=" * 60)