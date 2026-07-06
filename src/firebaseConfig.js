/**
 * @file firebaseConfig.js
 * @brief Firebase Application Initialization and Database Reference Export
 * @description Initializes the Firebase application instance and exports
 *              the Realtime Database reference for consumption across
 *              all application modules and components.
 * Project : Smart Farming Monitoring and Control System
 * Version : 1.8
 */

import { initializeApp } from 'firebase/app';
import { getDatabase }   from 'firebase/database';

const firebaseConfig = {
  apiKey:            "AIzaSyC0iHoN2OrbULFAqL54K-hFykdEpgvtmXs",
  authDomain:        "smart-farming-c51.firebaseapp.com",
  databaseURL:       "https://smart-farming-c51-default-rtdb.firebaseio.com",
  projectId:         "smart-farming-c51",
  storageBucket:     "smart-farming-c51.firebasestorage.app",
  messagingSenderId: "221641081617",
  appId:             "1:221641081617:android:b185e6fd172522845f42b0",
  measurementId:     "G-XXXXXXXXXX",
};

const app = initializeApp(firebaseConfig);

export const db = getDatabase(app);
export default db;