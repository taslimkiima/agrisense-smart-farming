/**
 * @file TrendChart.tsx
 * @brief Enterprise-Grade IoT Telemetry Visualization and ML Projection Chart
 * ----------------------------------------------------------------------------------
 */

import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface ChartPoint {
  time: string;
  value: number;
}

interface TrendChartProps {
  data: ChartPoint[];
  name: string;
  color: string;
  unit: string;
  predictionData?: ChartPoint[];
  isSoil: boolean;
  showPrediction?: boolean;
  CustomTooltipComponent?: React.ComponentType<any>;
  baseTimestamp?: string;
}

interface CombinedPoint {
  time: string;
  actualValue?: number;
  predictedValue?: number;
}

const TrendChart: React.FC<TrendChartProps> = ({
  data,
  name,
  color,
  unit,
  predictionData,
  isSoil,
  showPrediction = false,
  CustomTooltipComponent,
  baseTimestamp,
}) => {
  const PREDICTION_COLOR = '#d97706'; 
  const FUTURE_POINT_COLOR = '#dc2626'; 

  const chartDataSet = useMemo(() => {
    const actualMap = data.map((item) => ({ time: item.time, actualValue: item.value }));
    const predictionMap = (predictionData || []).map((item) => ({ time: item.time, predictedValue: item.value }));

    const combined = [...actualMap, ...predictionMap].reduce((acc, current) => {
      const existing = acc.find((item) => item.time === current.time);
      if (existing) {
        if ('actualValue' in current && current.actualValue !== undefined) {
          existing.actualValue = current.actualValue;
        }
        if ('predictedValue' in current && current.predictedValue !== undefined) {
          existing.predictedValue = current.predictedValue;
        }
      } else {
        acc.push({ ...current });
      }
      return acc;
    }, [] as CombinedPoint[]);

    return {
      finalData: combined.sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0)),
      actualLength: actualMap.length
    };
  }, [data, predictionData]);

  const CustomDot = (props: any) => {
    const { cx, cy, index } = props;
    if (!showPrediction || !predictionData || predictionData.length === 0) return null;

    const isLastPoint = index === chartDataSet.finalData.length - 1;
    if (isLastPoint && index >= chartDataSet.actualLength) {
      return <circle cx={cx} cy={cy} r={6} fill={FUTURE_POINT_COLOR} stroke="#ffffff" strokeWidth={2.5} className="drop-shadow-sm" />;
    }
    if (chartDataSet.actualLength > 0 && index === chartDataSet.actualLength - 1) {
      return <circle cx={cx} cy={cy} r={5} fill={PREDICTION_COLOR} stroke="#ffffff" strokeWidth={2} className="drop-shadow-sm" />;
    }
    return null;
  };

  const tooltipContent = CustomTooltipComponent
    ? (props: any) => <CustomTooltipComponent {...props} baseTimestamp={baseTimestamp} />
    : undefined;

  return (
    <div className="rounded-2xl border border-slate-950/[0.12] bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] font-sans antialiased">
      <h3 className="text-sm font-black uppercase tracking-wider text-slate-700 mb-4 border-l-4 border-slate-700 pl-3">
        {name}
      </h3>
      
      <div className="h-80 w-full overflow-hidden">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartDataSet.finalData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis
              dataKey="time"
              angle={-40}
              textAnchor="end"
              height={56}
              interval={Math.max(0, Math.floor(chartDataSet.finalData.length / 8))}
              stroke="#94a3b8"
              tick={{ fontSize: 10, fontWeight: 600, fontFamily: 'monospace' }}
            />
            <YAxis
              stroke="#94a3b8"
              tick={{ fontSize: 10, fontWeight: 600, fontFamily: 'monospace' }}
              label={{ value: `Unit: ${unit}`, angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10, offset: 20 }}
              domain={isSoil ? [30, 100] : ['auto', 'auto']}
            />
            <Tooltip
              content={tooltipContent}
              formatter={!tooltipContent ? (value: number, n: string) => [`${value.toFixed(2)} ${unit}`, n] : undefined}
            />
            <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 11, fontWeight: 700 }} />

            {data.length > 0 && (
              <Line 
                type="monotone" 
                dataKey="actualValue" 
                stroke={color} 
                name="Historical Field Data" 
                strokeWidth={3} 
                dot={false} 
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
            )}

            {showPrediction && predictionData && predictionData.length > 0 && (
              <Line
                type="monotone"
                dataKey="predictedValue"
                stroke={PREDICTION_COLOR}
                name="Regression Projection (4 Hours)"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={<CustomDot />}
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TrendChart;