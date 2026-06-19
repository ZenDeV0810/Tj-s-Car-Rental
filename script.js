// =========================================================
// Tj's Car Rental — fleet filtering + booking ticket logic
// =========================================================

const fleetGrid   = document.getElementById('fleetGrid');
const fleetEmpty  = document.getElementById('fleetEmpty');
const fleetEmptyQuery = document.getElementById('fleetEmptyQuery');
const searchInput = document.getElementById('search');
const sortSelect  = document.getElementById('sort');
const ticket       = document.querySelector('.ticket');

const PLACEHOLDER_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" fill="#ECE6D6"/>
    <path d="M8 38l4-14a6 6 0 0 1 5.8-4.3h28.4A6 6 0 0 1 52 23.7l4 14M8 38h48v10a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-2H16v2a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V38z" fill="none" stroke="#6B7280" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="18" cy="42" r="3" fill="#6B7280"/>
    <circle cx="46" cy="42" r="3" fill="#6B7280"/>
  </svg>`
)}`;

// Swap to a placeholder if a car photo fails to load (missing file, wrong path, etc.)
document.querySelectorAll('.car img').forEach(img => {
  img.addEventListener('error', () => {
    img.src = PLACEHOLDER_SVG;
  }, { once: true });
});

// ---------- Search + sort ----------
function applyFilters(){
  const query = searchInput.value.trim().toLowerCase();
  const cars = Array.from(fleetGrid.querySelectorAll('.car'));
  let visibleCount = 0;

  cars.forEach(car => {
    const matches = car.dataset.name.toLowerCase().includes(query);
    car.hidden = !matches;
    if (matches) visibleCount++;
  });

  fleetEmpty.hidden = visibleCount !== 0;
  fleetEmptyQuery.textContent = searchInput.value.trim();

  const sortMode = sortSelect.value;
  if (sortMode !== 'default'){
    const sorted = cars.slice().sort((a, b) => {
      const diff = Number(a.dataset.price) - Number(b.dataset.price);
      return sortMode === 'price-asc' ? diff : -diff;
    });
    sorted.forEach(car => fleetGrid.appendChild(car));
  }
}

searchInput.addEventListener('input', applyFilters);
sortSelect.addEventListener('change', applyFilters);

// ---------- Booking ticket ----------
fleetGrid.addEventListener('click', (event) => {
  const button = event.target.closest('.rent-btn');
  if (!button) return;
  const car = button.closest('.car');
  openTicket(car);
});

function openTicket(car){
  document.querySelectorAll('.car.is-selected').forEach(c => c.classList.remove('is-selected'));
  car.classList.add('is-selected');

  const name  = car.dataset.name;
  const price = Number(car.dataset.price);
  const category = car.dataset.category;
  const imgSrc = car.querySelector('img').src;

  const todayISO = new Date().toISOString().split('T')[0];

  ticket.innerHTML = `
    <div class="ticket-head">
      <p class="ticket-head__eyebrow">${category} &middot; Booking ticket</p>
      <h2>${name}</h2>
      <img src="${imgSrc}" alt="${name}">
    </div>
    <div class="ticket-perf"></div>
    <div class="ticket-body">
      <p class="ticket-body__rate">&#8369;${price.toLocaleString()} / day</p>

      <form class="booking-form" novalidate>
        <div class="field">
          <label for="fullName">Full name</label>
          <input id="fullName" name="fullName" type="text" autocomplete="name" required>
          <span class="field-error" data-error-for="fullName"></span>
        </div>

        <div class="field">
          <label for="phone">Phone number</label>
          <input id="phone" name="phone" type="tel" inputmode="numeric" placeholder="09XXXXXXXXX" autocomplete="tel" required>
          <span class="field-error" data-error-for="phone"></span>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="pickupDate">Pick-up date</label>
            <input id="pickupDate" name="pickupDate" type="date" min="${todayISO}" required>
          </div>
          <div class="field">
            <label for="pickupTime">Pick-up time</label>
            <input id="pickupTime" name="pickupTime" type="time" required>
          </div>
        </div>
        <span class="field-error" data-error-for="pickupDate"></span>

        <div class="field-row">
          <div class="field">
            <label for="returnDate">Return date</label>
            <input id="returnDate" name="returnDate" type="date" min="${todayISO}" required>
          </div>
          <div class="field">
            <label for="returnTime">Return time</label>
            <input id="returnTime" name="returnTime" type="time" required>
          </div>
        </div>
        <span class="field-error" data-error-for="returnDate"></span>

        <div class="ticket-total">
          <span class="ticket-total__label">Total (<span id="dayCount">0</span> day<span id="dayPlural">s</span>)</span>
          <span class="ticket-total__value" id="totalValue">&#8369;0</span>
        </div>

        <button type="submit" class="confirm-btn">Confirm booking</button>
        <button type="button" class="cancel-btn">Cancel</button>
      </form>
    </div>
  `;

  const form = ticket.querySelector('.booking-form');
  const pickupDate = form.pickupDate;
  const pickupTime = form.pickupTime;
  const returnDate = form.returnDate;
  const returnTime = form.returnTime;
  const dayCountEl = form.querySelector('#dayCount');
  const dayPluralEl = form.querySelector('#dayPlural');
  const totalValueEl = form.querySelector('#totalValue');

  function recalcTotal(){
    const days = computeDays(pickupDate.value, pickupTime.value, returnDate.value, returnTime.value);
    const billableDays = days && days > 0 ? days : 0;
    dayCountEl.textContent = billableDays;
    dayPluralEl.textContent = billableDays === 1 ? '' : 's';
    totalValueEl.textContent = `\u20B1${(billableDays * price).toLocaleString()}`;
    return billableDays;
  }

  [pickupDate, pickupTime, returnDate, returnTime].forEach(input => {
    input.addEventListener('input', recalcTotal);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateForm(form)) return;

    const days = recalcTotal();
    const total = days * price;
    const fullName = form.fullName.value.trim();

    showConfirmation({
      name, imgSrc, fullName,
      pickup: `${form.pickupDate.value} ${form.pickupTime.value}`,
      ret: `${form.returnDate.value} ${form.returnTime.value}`,
      days, total
    });
  });

  ticket.querySelector('.cancel-btn').addEventListener('click', () => {
    car.classList.remove('is-selected');
    resetTicket();
  });
}

function computeDays(d1, t1, d2, t2){
  if (!d1 || !t1 || !d2 || !t2) return null;
  const start = new Date(`${d1}T${t1}`);
  const end = new Date(`${d2}T${t2}`);
  const diffMs = end - start;
  if (diffMs <= 0) return null;
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

function validateForm(form){
  let valid = true;
  const setError = (field, message) => {
    const el = form.querySelector(`[data-error-for="${field}"]`);
    if (el) el.textContent = message;
    if (message) valid = false;
  };

  setError('fullName', form.fullName.value.trim() ? '' : 'Please enter your name.');

  const phoneDigits = form.phone.value.replace(/\D/g, '');
  setError('phone', /^09\d{9}$/.test(phoneDigits) ? '' : 'Enter a valid PH mobile number (09XXXXXXXXX).');

  const days = computeDays(form.pickupDate.value, form.pickupTime.value, form.returnDate.value, form.returnTime.value);
  if (!form.pickupDate.value || !form.pickupTime.value){
    setError('pickupDate', 'Pick-up date and time are required.');
  } else if (!form.returnDate.value || !form.returnTime.value){
    setError('returnDate', 'Return date and time are required.');
  } else if (days === null){
    setError('returnDate', 'Return must be after pick-up.');
  } else {
    setError('pickupDate', '');
    setError('returnDate', '');
  }

  return valid;
}

function showConfirmation({ name, fullName, pickup, ret, days, total }){
  ticket.innerHTML = `
    <div class="confirm-screen">
      <div class="confirm-stamp">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <h2>Booking confirmed</h2>
      <p>Thanks, <strong>${escapeHtml(fullName)}</strong>! Your <strong>${name}</strong> is reserved
      from <strong>${formatDT(pickup)}</strong> to <strong>${formatDT(ret)}</strong>
      (${days} day${days === 1 ? '' : 's'}) for a total of <strong>&#8369;${total.toLocaleString()}</strong>.
      We'll text you the details shortly.</p>
      <button type="button" class="confirm-btn" id="bookAnother">Book another car</button>
    </div>
  `;
  ticket.querySelector('#bookAnother').addEventListener('click', () => {
    document.querySelectorAll('.car.is-selected').forEach(c => c.classList.remove('is-selected'));
    resetTicket();
  });
}

function resetTicket(){
  ticket.innerHTML = `
    <div class="ticket__stub">
      <svg class="ticket__icon" viewBox="0 0 64 64" aria-hidden="true">
        <path d="M8 38l4-14a6 6 0 0 1 5.8-4.3h28.4A6 6 0 0 1 52 23.7l4 14M8 38h48v10a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-2H16v2a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V38z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="18" cy="42" r="3" fill="currentColor"/>
        <circle cx="46" cy="42" r="3" fill="currentColor"/>
      </svg>
      <h2>Pick a car to start</h2>
      <p>Your booking ticket will appear here.</p>
    </div>
  `;
}

function formatDT(value){
  const d = new Date(value.replace(' ', 'T'));
  if (isNaN(d)) return value;
  return d.toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}