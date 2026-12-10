import { Sunrise, Sun, Moon, Pill, Calendar, Package, Info, CheckCircle2 } from 'lucide-react';

export function DigitalPrescriptionCard({ prescription, className = '' }) {
  const { card } = prescription;

  const slots = [
    { key: 'morning', title: 'Morning', Icon: Sunrise, data: card.morning },
    { key: 'afternoon', title: 'Afternoon', Icon: Sun, data: card.afternoon },
    { key: 'night', title: 'Night', Icon: Moon, data: card.night },
  ];

  return (
    <article
      className={`rx-card ${className}`.trim()}
      aria-label={`Organized schedule for ${card.medicineName}`}
    >
      <div className="rx-card-top rx-anim-top">
        <span className="rx-badge">
          <CheckCircle2 size={13} strokeWidth={2.2} />
          Organized Schedule
        </span>
      </div>

      <div className="rx-med-head rx-anim-head">
        <div>
          <h3 className="rx-med-name">{card.medicineName}</h3>
          <div className="rx-med-strength">{card.strength}</div>
        </div>
        <div className="rx-pattern-badge" aria-label={`Dosage pattern ${card.pattern}`}>
          {card.pattern}
        </div>
      </div>

      <div className="rx-slots">
        {slots.map(({ key, title, Icon, data }) => {
          const isActive = data.pills > 0;
          return (
            <div
              key={key}
              className={`rx-slot rx-anim-slot ${isActive ? 'rx-slot--active' : 'rx-slot--empty'}`}
            >
              <div className="rx-slot-head">
                <span>{title}</span>
                <Icon size={15} strokeWidth={1.9} className="rx-slot-icon" />
              </div>
              <div className="rx-slot-dose">{data.label}</div>
              <div className="rx-slot-time">
                {data.time} · {data.context}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rx-metrics">
        <div className="rx-metric rx-anim-metric">
          <Pill size={15} strokeWidth={1.9} className="rx-metric-icon" />
          <div>
            <div className="rx-metric-label">Pills / Day</div>
            <div className="rx-metric-val">{card.pillsPerDay}</div>
          </div>
        </div>
        <div className="rx-metric rx-anim-metric">
          <Calendar size={15} strokeWidth={1.9} className="rx-metric-icon" />
          <div>
            <div className="rx-metric-label">Duration</div>
            <div className="rx-metric-val">{card.duration}</div>
          </div>
        </div>
        <div className="rx-metric rx-anim-metric">
          <Package size={15} strokeWidth={1.9} className="rx-metric-icon" />
          <div>
            <div className="rx-metric-label">Total Tablets</div>
            <div className="rx-metric-val">{card.totalQuantity}</div>
          </div>
        </div>
      </div>

      <div className="rx-note rx-anim-note">
        <Info size={14} strokeWidth={2} />
        <span>{card.note}</span>
      </div>
    </article>
  );
}
