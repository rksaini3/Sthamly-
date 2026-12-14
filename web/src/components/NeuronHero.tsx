// Sthamly web: login ke upar Sthamly ka apna न्यूरॉन लोगो. Dheere se tairta hai aur uspar roshni ki lehar guzarti hai.
// Sirf CSS. Reduced-motion par animation ruk jati hai.
import "./NeuronHero.css";

export function NeuronHero() {
  return (
    <div className="nh-wrap" aria-hidden="true">
      <img className="nh-logo" src="/brand-logo.png" alt="" width="256" height="256" decoding="async" />
    </div>
  );
}
