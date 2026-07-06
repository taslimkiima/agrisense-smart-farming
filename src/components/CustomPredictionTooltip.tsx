// src/components/CustomPredictionTooltip.tsx
import React from 'react';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
dayjs.extend(duration);

interface CustomPredictionTooltipProps {
  active?: boolean;
  payload?: any[];
  baseTimestamp?: string;
}

const CustomPredictionTooltip: React.FC<CustomPredictionTooltipProps> = ({ active, payload, baseTimestamp }) => {
  if (!active || !payload || !payload.length) return null;

  const dataPoint = payload[0].payload;
  const predictedTimeStr = dataPoint.time;

  let durationLabel = '';
  if (baseTimestamp) {
    const baseTime = dayjs(baseTimestamp, 'DD MMMM YYYY HH:mm');
    let predictedMoment = dayjs(`${baseTime.format('DD MMMM YYYY')} ${predictedTimeStr}`, 'DD MMMM YYYY HH:mm');
    if (predictedMoment.isBefore(baseTime)) {
      predictedMoment = predictedMoment.add(1, 'day');
    }
    const diffMinutes = predictedMoment.diff(baseTime, 'minute');
    durationLabel = dayjs.duration(diffMinutes, 'minutes').humanize();
  }

  const value = typeof dataPoint.actualValue === 'number' ? dataPoint.actualValue : dataPoint.predictedValue;

  return (
    <div className="rounded-xl border border-paper-300 bg-paper-50 p-3.5 shadow-lifted text-sm">
      <p className="font-medium text-forest-700 mb-1">{predictedTimeStr}</p>
      {durationLabel && <p className="text-xs text-sage-400 mb-1.5">Projection +{durationLabel}</p>}
      <p className="font-display text-lg font-medium text-forest-600">
        {typeof value === 'number' ? value.toFixed(1) : '-'}%
      </p>
    </div>
  );
};

export default CustomPredictionTooltip;