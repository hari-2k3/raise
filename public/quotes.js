// Rotating quotes on the sign-in page: public service, honesty, courage and respect.
// Shuffled on every visit; a new one every 10 seconds.
(function () {
  const QUOTES = [
    ['Recall the face of the poorest and the weakest man whom you may have seen, and ask yourself, if the step you contemplate is going to be of any use to him.', 'Mahatma Gandhi'],
    ['Real Swaraj will come not by the acquisition of authority by a few but by the acquisition of the capacity by all to resist authority when it is abused.', 'Mahatma Gandhi'],
    ['My notion of democracy is that under it the weakest should have the same opportunity as the strongest.', 'Mahatma Gandhi'],
    ['Non-cooperation with evil is as much a duty as is cooperation with good.', 'Mahatma Gandhi'],
    ['Strength does not come from physical capacity. It comes from an indomitable will.', 'Mahatma Gandhi'],
    ['Truth stands, even if there be no public support. It is self-sustained.', 'Mahatma Gandhi'],
    ['Honest disagreement is often a good sign of progress.', 'Mahatma Gandhi'],
    ['Freedom is not worth having if it does not include the freedom to make mistakes.', 'Mahatma Gandhi'],
    ['The weak can never forgive. Forgiveness is the attribute of the strong.', 'Mahatma Gandhi'],
    ["Earth provides enough to satisfy every man's needs, but not every man's greed.", 'Mahatma Gandhi'],
    ['A small body of determined spirits fired by an unquenchable faith in their mission can alter the course of history.', 'Mahatma Gandhi'],
    ['Service which is rendered without joy helps neither the servant nor the served.', 'Mahatma Gandhi'],
    ['However bad a Constitution may be, it may turn out to be good if those who are called to work it, happen to be a good lot.', 'Dr. B. R. Ambedkar'],
    ['Political democracy cannot last unless there lies at the base of it social democracy.', 'Dr. B. R. Ambedkar'],
    ['They alone live who live for others.', 'Swami Vivekananda'],
    ['So long as the millions live in hunger and ignorance, I hold every man a traitor who, having been educated at their expense, pays not the least heed to them.', 'Swami Vivekananda'],
    ['Arise, awake, and stop not till the goal is reached.', 'Swami Vivekananda'],
    ['Where the mind is without fear and the head is held high … into that heaven of freedom, my Father, let my country awake.', 'Rabindranath Tagore'],
    ['Satyameva Jayate. Truth alone triumphs.', 'Mundaka Upanishad · National motto of India'],
    ['Justice, social, economic and political; liberty of thought, expression, belief, faith and worship; equality of status and of opportunity.', 'Preamble, Constitution of India'],
  ];
  const order = QUOTES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let k = 0;
  function show() {
    const box = document.getElementById('quote');
    if (!box) return;
    const [text, by] = QUOTES[order[k % order.length]];
    k++;
    box.classList.remove('in');
    setTimeout(() => {
      document.getElementById('quoteText').textContent = '“' + text + '”';
      document.getElementById('quoteBy').textContent = '— ' + by;
      box.classList.add('in');
    }, box.dataset.ready ? 400 : 0);
    box.dataset.ready = '1';
  }
  window.RaiseQuotes = { count: QUOTES.length };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  setInterval(show, 10000);
})();
