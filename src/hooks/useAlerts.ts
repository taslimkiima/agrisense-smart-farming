// src/hooks/useAlerts.ts
import { useState, useEffect, useRef } from 'react';
import { ref, onValue } from 'firebase/database';
import db from '../firebaseConfig.js';
import { evaluateAlerts } from '../utils/alertEngine';
import type { AlertItem } from '../utils/alertEngine';

const MAX_HISTORY = 30;

export function useAlerts() {
  const [activeAlerts, setActiveAlerts] = useState<AlertItem[]>([]);
  const [history, setHistory] = useState<AlertItem[]>([]);
  const seenIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const unsubscribe = onValue(ref(db, 'monitoring'), (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.val();
      const evaluated = evaluateAlerts(data);
      setActiveAlerts(evaluated);

      // Tambahkan ke riwayat hanya alert baru (belum pernah tercatat pada siklus ini)
      const freshOnes = evaluated.filter((a) => !seenIds.current.has(a.id));
      if (freshOnes.length > 0) {
        freshOnes.forEach((a) => seenIds.current.add(a.id));
        setHistory((prev) => [...freshOnes, ...prev].slice(0, MAX_HISTORY));
      }

      // Hapus dari "seen" kalau kondisinya sudah tidak aktif lagi,
      // supaya kalau muncul lagi nanti, tercatat sebagai kejadian baru.
      const activeIds = new Set(evaluated.map((a) => a.id));
      seenIds.current.forEach((id) => {
        if (!activeIds.has(id)) seenIds.current.delete(id);
      });
    });
    return () => unsubscribe();
  }, []);

  return { activeAlerts, history };
}
