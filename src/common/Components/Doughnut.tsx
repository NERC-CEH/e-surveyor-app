import { Doughnut as DoughnutChart } from 'react-chartjs-2';
import config from 'common/config';

const { positiveThreshold, possibleThreshold } = config;

const options = {
  cutout: '80%',
  layout: {
    padding: { top: -9 }, // for some reason the chart is moved down
  },
  tooltip: { enabled: false }, // Disable the on-canvas tooltip
  animation: { animation: false, animateRotate: false },
};

const getBand = (probability: number) => {
  if (probability >= positiveThreshold)
    return { color: '#4b9a43', maxPercent: 100 };

  if (probability >= possibleThreshold)
    return { color: '#ffbc5e', maxPercent: positiveThreshold * 100 - 1 };

  return { color: '#ff4e46', maxPercent: possibleThreshold * 100 - 1 };
};

type Props = { probability: number };

const Doughnut = ({ probability }: Props) => {
  const { color, maxPercent } = getBand(probability);
  const score = probability * 100;
  // Don't round a score up into a band it hasn't reached.
  const displayedScore = Math.min(Math.round(score), maxPercent);

  const data = {
    datasets: [
      {
        data: [score, 100 - score],
        backgroundColor: [color, '#e2e2e2'],
        borderWidth: [0, 0],
      },
    ],
  };

  return (
    <div className="p-1.25 relative size-13 shrink-0 self-center">
      <DoughnutChart data={data} options={options} redraw />
      <div
        className="absolute top-0 left-0 flex h-full w-full items-center justify-center text-[0.7em]"
        style={probability === 0 ? { color } : undefined}
      >
        {displayedScore}%
      </div>
    </div>
  );
};

export default Doughnut;
