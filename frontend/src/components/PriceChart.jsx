import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../constants/categories';
import { useTheme } from '../context/ThemeContext';

export default function PriceChart({ bids = [], startingPrice = 0 }) {
  const { theme } = useTheme();

  if (!bids.length) {
    return (
      <div className="empty-inline">
        No bids yet. The price chart will appear once bidding begins.
      </div>
    );
  }

  const isDark = theme === 'dark';
  const strokeColor = isDark ? '#d4b062' : '#9a7428';
  const gridColor = isDark ? '#262626' : '#e4e4e7';
  const axisColor = isDark ? '#a1a1aa' : '#71717a';

  const chronological = [...bids].reverse();
  const data = [
    {
      label: 'Start',
      amount: Number(startingPrice) || 0,
    },
    ...chronological.map((bid) => ({
      label: new Date(bid.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      amount: bid.amount,
    })),
  ];

  return (
    <div className="chart-wrapper">
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={strokeColor} stopOpacity={0.22} />
              <stop offset="95%" stopColor={strokeColor} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            stroke={axisColor}
            tick={{ fill: axisColor, fontSize: 12 }}
            tickLine={false}
          />
          <YAxis
            stroke={axisColor}
            tick={{ fill: axisColor, fontSize: 12 }}
            tickLine={false}
            tickFormatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`}
            width={78}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: isDark ? '#141414' : '#ffffff',
              border: `1px solid ${isDark ? '#2e2e32' : '#e4e4e7'}`,
              borderRadius: '8px',
              color: isDark ? '#ededed' : '#111111',
              fontSize: '0.85rem',
            }}
            formatter={(value) => [formatCurrency(value), 'Price']}
          />
          <Area
            type="monotone"
            dataKey="amount"
            stroke={strokeColor}
            strokeWidth={2}
            fill="url(#priceFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
