/* Portfolio sample tools — all client-side, localStorage persistence. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var fmt = function (n) {
    n = Number(n) || 0;
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  var today = function () { return new Date().toISOString().slice(0, 10); };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('mk_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('mk_' + k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------- Project grid + routing ---------- */
  var PROJECTS = [
    { id: 'maintlog',  cat: 'Maintenance', name: 'Maintenance Log Tracker', desc: 'Log every repair job with fault, action and status. Export to CSV.' },
    { id: 'scheduler', cat: 'Maintenance', name: 'Preventive Maintenance Scheduler', desc: 'Track service intervals per appliance and see what is due next.' },
    { id: 'diagnosis', cat: 'Maintenance', name: 'Fault Diagnosis Checklist', desc: 'Guided checks for common appliance faults, in a technician\'s order.' },
    { id: 'inventory', cat: 'Warehouse',   name: 'Parts Inventory Tracker', desc: 'Stock levels with minimum thresholds and low-stock flags.' },
    { id: 'quote',     cat: 'Maintenance', name: 'Repair Quote Calculator', desc: 'Parts and labour lines with optional VAT, printable as a quote.' },
    { id: 'workorder', cat: 'Maintenance', name: 'Work Order Form', desc: 'A printable work order for repair visits, with sign-off block.' },
    { id: 'ledger',    cat: 'Accounting',  name: 'Simple Ledger', desc: 'Money in and out with a running balance and monthly totals.' },
    { id: 'invoice',   cat: 'Accounting',  name: 'Invoice Generator', desc: 'Clean invoices with line items and 15% VAT, print-ready.' },
    { id: 'expenses',  cat: 'Accounting',  name: 'Expense Tracker', desc: 'Expenses by category with totals and a bar chart.' },
    { id: 'vat',       cat: 'Accounting',  name: 'VAT Calculator', desc: 'Add or remove Saudi 15% VAT in either direction.' },
    { id: 'currency',  cat: 'Accounting',  name: 'Currency Converter', desc: 'SAR, EGP and USD conversion with editable sample rates.' }
  ];

  var grid = $('project-grid');
  if (grid) {
    grid.innerHTML = PROJECTS.map(function (p) {
      return '<div class="proj"><span class="tag">' + esc(p.cat) + ' &middot; sample</span>' +
        '<h3>' + esc(p.name) + '</h3><p>' + esc(p.desc) + '</p>' +
        '<a class="open" href="#tool/' + p.id + '">Open tool &rarr;</a></div>';
    }).join('');
  }

  function route() {
    var h = location.hash || '';
    var m = h.match(/^#tool\/([a-z]+)$/);
    var pages = document.querySelectorAll('.tool-page');
    for (var i = 0; i < pages.length; i++) pages[i].classList.remove('active');
    var home = $('home');
    if (m && $('tool-' + m[1])) {
      $('tool-' + m[1]).classList.add('active');
      if (home) home.style.display = 'none';
      window.scrollTo(0, 0);
    } else {
      if (home) home.style.display = '';
      if (h.length > 1 && !m) {
        var t = document.querySelector(h);
        if (t) t.scrollIntoView();
      }
    }
  }
  window.addEventListener('hashchange', route);

  /* ---------- 1. Maintenance Log ---------- */
  (function () {
    var rows = store.get('maintlog', []);
    function save() { store.set('maintlog', rows); }
    function render() {
      var f = $('ml-filter').value;
      var list = rows.filter(function (r) { return !f || r.status === f; });
      $('ml-rows').innerHTML = list.map(function (r) {
        var i = rows.indexOf(r);
        return '<tr><td>' + esc(r.date) + '</td><td>' + esc(r.appliance) + (r.model ? ' <span style="color:var(--muted)">(' + esc(r.model) + ')</span>' : '') +
          '</td><td>' + esc(r.fault) + '</td><td>' + esc(r.action) + '</td>' +
          '<td><span class="pill ' + (r.status === 'Completed' ? 'done' : 'open') + '">' + esc(r.status) + '</span></td>' +
          '<td class="no-print"><button class="warn" data-del="' + i + '">Delete</button></td></tr>';
      }).join('') || '<tr><td colspan="6" style="color:var(--muted)">No entries yet.</td></tr>';
      $('ml-count').textContent = list.length + ' of ' + rows.length + ' entries shown.';
    }
    $('ml-add').addEventListener('click', function () {
      var r = { date: $('ml-date').value || today(), appliance: $('ml-appliance').value.trim(), model: $('ml-model').value.trim(),
        fault: $('ml-fault').value.trim(), action: $('ml-action').value.trim(), status: $('ml-status').value };
      if (!r.appliance || !r.fault) { alert('Appliance and fault are required.'); return; }
      rows.push(r); save(); render();
      $('ml-appliance').value = $('ml-model').value = $('ml-fault').value = $('ml-action').value = '';
    });
    $('ml-filter').addEventListener('change', render);
    $('ml-rows').addEventListener('click', function (e) {
      var i = e.target.getAttribute('data-del');
      if (i !== null) { rows.splice(Number(i), 1); save(); render(); }
    });
    $('ml-export').addEventListener('click', function () {
      var csv = 'Date,Appliance,Model,Fault,Action,Status\n' + rows.map(function (r) {
        return [r.date, r.appliance, r.model, r.fault, r.action, r.status].map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = 'maintenance-log.csv'; a.click();
    });
    $('ml-date').value = today(); render();
  })();

  /* ---------- 2. Preventive Maintenance Scheduler ---------- */
  (function () {
    var items = store.get('scheduler', []);
    function save() { store.set('scheduler', items); }
    function addMonths(d, m) { var x = new Date(d); x.setMonth(x.getMonth() + m); return x; }
    function render() {
      var now = new Date(); now.setHours(0, 0, 0, 0);
      $('pm-rows').innerHTML = items.map(function (it, i) {
        var due = addMonths(it.last, it.interval);
        var days = Math.round((due - now) / 86400000);
        var status, cls;
        if (days < 0) { status = 'Overdue by ' + (-days) + 'd'; cls = 'low'; }
        else if (days <= 30) { status = 'Due in ' + days + 'd'; cls = 'open'; }
        else { status = 'OK (' + days + 'd left)'; cls = 'done'; }
        return '<tr><td>' + esc(it.name) + '</td><td>' + it.interval + ' mo</td><td>' + esc(it.last) + '</td>' +
          '<td>' + due.toISOString().slice(0, 10) + '</td><td><span class="pill ' + cls + '">' + status + '</span></td>' +
          '<td class="no-print"><button class="warn" data-del="' + i + '">Delete</button></td></tr>';
      }).join('') || '<tr><td colspan="6" style="color:var(--muted)">No appliances yet.</td></tr>';
    }
    $('pm-add').addEventListener('click', function () {
      var it = { name: $('pm-name').value.trim(), interval: Number($('pm-interval').value), last: $('pm-last').value };
      if (!it.name || !it.interval || !it.last) { alert('All fields are required.'); return; }
      items.push(it); save(); render();
      $('pm-name').value = '';
    });
    $('pm-rows').addEventListener('click', function (e) {
      var i = e.target.getAttribute('data-del');
      if (i !== null) { items.splice(Number(i), 1); save(); render(); }
    });
    $('pm-last').value = today(); render();
  })();

  /* ---------- 3. Fault Diagnosis Checklist ---------- */
  (function () {
    var KB = {
      'Washing machine': {
        'Not draining': ['Check the drain hose for kinks or blockages.', 'Clean the drain pump filter (front lower panel on most machines).', 'Listen for the pump running during the drain cycle; if silent, test the pump and its wiring.', 'Check the lid/door switch if the cycle will not advance.'],
        'Not spinning': ['Confirm the load is balanced; redistribute and retry.', 'Check the drive belt for wear or breakage (belt-drive models).', 'Test the lid switch and door lock.', 'Inspect motor brushes on brushed motors.'],
        'Leaking water': ['Inspect door gasket for tears or trapped debris.', 'Check inlet and drain hose connections and clamps.', 'Look for cracks in the detergent drawer and its housing.', 'Check the pump seal and tub for leaks.'],
        'No power': ['Check the outlet with another device.', 'Inspect the power cord and plug for damage.', 'Check the door lock; many machines stay dead when it fails.', 'Test the main control board fuse.']
      },
      'Refrigerator': {
        'Not cooling': ['Clean the condenser coils.', 'Confirm the condenser fan is running.', 'Check the evaporator for ice build-up (defrost system fault).', 'Listen for the compressor; if it clicks and stops, test the start relay and overload protector.'],
        'Freezer cold, fridge warm': ['Check the evaporator fan in the freezer.', 'Clear the air vents between the compartments.', 'Test the damper control.', 'Check defrost system; frost can block airflow.'],
        'Leaking water': ['Clear the defrost drain tube.', 'Check the drain pan for cracks.', 'Level the unit so water flows to the drain.'],
        'Too noisy': ['Check the condenser and evaporator fan blades for obstruction.', 'Confirm the unit is level.', 'Listen for compressor rattling; mounts can wear.']
      },
      'Oven / cooker': {
        'Not heating': ['Test the heating element for continuity (electric).', 'Check the oven thermostat or temperature sensor.', 'For gas: check the igniter glow and gas supply.', 'Inspect the selector switch and wiring.'],
        'Uneven cooking': ['Test both elements; a failed element causes hot spots.', 'Check the convection fan if fitted.', 'Calibrate or replace the thermostat.'],
        'Door not closing': ['Inspect hinges and springs.', 'Check the door seal/gasket.', 'Check the latch mechanism.']
      },
      'Dishwasher': {
        'Not draining': ['Clean the filter and sump area.', 'Check the drain hose for kinks and the air gap if fitted.', 'Test the drain pump.'],
        'Not cleaning well': ['Clean the spray arms and their nozzles.', 'Check water inlet; low water level reduces wash pressure.', 'Confirm the wash pump runs with normal sound.', 'Check detergent dispenser operation.'],
        'Leaking': ['Inspect the door gasket.', 'Check hose and pump seals.', 'Verify the unit is level and not over-sudsing from wrong detergent.']
      },
      'Dryer': {
        'Not heating': ['Test the heating element for continuity.', 'Check the thermal fuse and thermostats.', 'Confirm full voltage supply (two-pole breaker).', 'Clean the vent; blocked venting trips safety thermostats.'],
        'Not tumbling': ['Check the drive belt.', 'Test the door switch.', 'Inspect the idler pulley and drum rollers.', 'Test the motor.'],
        'Takes too long': ['Clean lint filter and full vent path.', 'Check moisture sensor bars.', 'Verify heating element cycles correctly.']
      },
      'Microwave': {
        'Not heating': ['Check the door interlock switches.', 'Test the high-voltage diode.', 'Magnetron and high-voltage capacitor checks are high-voltage work; discharge the capacitor first.', 'Check the thermal fuse.'],
        'Sparking': ['Clean the waveguide cover.', 'Check for damaged rack or chipped interior paint exposing metal.', 'Remove any metal objects or foil.'],
        'Turntable not turning': ['Check the turntable motor.', 'Confirm the coupler and roller ring are seated.', 'Test the door switches.']
      }
    };
    var appSel = $('dg-appliance'), symSel = $('dg-symptom');
    appSel.addEventListener('change', function () {
      var app = appSel.value;
      if (!app || !KB[app]) { symSel.disabled = true; symSel.innerHTML = '<option>Choose an appliance first</option>'; $('dg-result').classList.add('hidden'); return; }
      symSel.disabled = false;
      symSel.innerHTML = '<option value="">Choose…</option>' + Object.keys(KB[app]).map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('');
      $('dg-result').classList.add('hidden');
    });
    symSel.addEventListener('change', function () {
      var app = appSel.value, sym = symSel.value;
      var box = $('dg-result');
      if (!app || !sym) { box.classList.add('hidden'); return; }
      box.innerHTML = '<strong>' + esc(app) + ' — ' + esc(sym) + '</strong><ol style="padding-left:20px;margin-top:8px">' +
        KB[app][sym].map(function (s) { return '<li style="margin-bottom:4px">' + esc(s) + '</li>'; }).join('') + '</ol>';
      box.classList.remove('hidden');
    });
  })();

  /* ---------- 4. Parts Inventory ---------- */
  (function () {
    var parts = store.get('inventory', []);
    function save() { store.set('inventory', parts); }
    function render() {
      $('iv-rows').innerHTML = parts.map(function (p, i) {
        var low = p.qty <= p.min;
        return '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.sku || '—') + '</td><td>' + p.qty + '</td><td>' + p.min + '</td>' +
          '<td><span class="pill ' + (low ? 'low' : 'done') + '">' + (low ? 'Low stock' : 'OK') + '</span></td>' +
          '<td class="no-print"><button class="ghost" data-adj="-1" data-i="' + i + '">−1</button> ' +
          '<button class="ghost" data-adj="1" data-i="' + i + '">+1</button> ' +
          '<button class="warn" data-del="' + i + '">Delete</button></td></tr>';
      }).join('') || '<tr><td colspan="6" style="color:var(--muted)">No parts yet.</td></tr>';
    }
    $('iv-add').addEventListener('click', function () {
      var p = { name: $('iv-name').value.trim(), sku: $('iv-sku').value.trim(), qty: Number($('iv-qty').value) || 0, min: Number($('iv-min').value) || 0 };
      if (!p.name) { alert('Part name is required.'); return; }
      parts.push(p); save(); render();
      $('iv-name').value = $('iv-sku').value = '';
    });
    $('iv-rows').addEventListener('click', function (e) {
      var i = e.target.getAttribute('data-i'), del = e.target.getAttribute('data-del');
      if (i !== null) {
        var p = parts[Number(i)];
        p.qty = Math.max(0, p.qty + Number(e.target.getAttribute('data-adj')));
        save(); render();
      } else if (del !== null) { parts.splice(Number(del), 1); save(); render(); }
    });
    render();
  })();

  /* ---------- 5. Repair Quote ---------- */
  (function () {
    var lines = [];
    $('qt-date').value = today();
    function render() {
      var sub = lines.reduce(function (s, l) { return s + l.qty * l.price; }, 0);
      var vatOn = $('qt-vat').checked;
      var vat = vatOn ? sub * 0.15 : 0;
      var rows = lines.map(function (l, i) {
        return '<tr><td>' + esc(l.desc) + '</td><td>' + esc(l.type) + '</td><td>' + l.qty + '</td><td>' + fmt(l.price) + '</td><td>' + fmt(l.qty * l.price) + '</td>' +
          '<td class="no-print"><button class="warn" data-del="' + i + '">Remove</button></td></tr>';
      }).join('');
      $('qt-preview').innerHTML =
        '<div class="card"><h3 style="margin-bottom:4px">Repair Quote</h3>' +
        '<p style="color:var(--muted);font-size:14px">Customer: ' + esc($('qt-customer').value || '—') + ' &middot; Date: ' + esc($('qt-date').value) + '</p>' +
        '<table><thead><tr><th>Description</th><th>Type</th><th>Qty</th><th>Unit (SAR)</th><th>Total (SAR)</th><th class="no-print"></th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="6" style="color:var(--muted)">No lines yet.</td></tr>') + '</tbody>' +
        '<tfoot><tr class="total-row"><td colspan="4">Subtotal</td><td>' + fmt(sub) + '</td><td class="no-print"></td></tr>' +
        (vatOn ? '<tr><td colspan="4">VAT (15%)</td><td>' + fmt(vat) + '</td><td class="no-print"></td></tr>' : '') +
        '<tr class="total-row"><td colspan="4"><strong>Total</strong></td><td><strong>' + fmt(sub + vat) + ' SAR</strong></td><td class="no-print"></td></tr></tfoot></table></div>';
    }
    $('qt-add').addEventListener('click', function () {
      var l = { desc: $('qt-desc').value.trim(), type: $('qt-type').value, qty: Number($('qt-qty').value) || 0, price: Number($('qt-price').value) || 0 };
      if (!l.desc || l.qty <= 0) { alert('Description and quantity are required.'); return; }
      lines.push(l); render();
      $('qt-desc').value = ''; $('qt-qty').value = 1; $('qt-price').value = 0;
    });
    $('qt-preview').addEventListener('click', function (e) {
      var i = e.target.getAttribute('data-del');
      if (i !== null) { lines.splice(Number(i), 1); render(); }
    });
    ['qt-customer', 'qt-date'].forEach(function (id) { $(id).addEventListener('input', render); });
    $('qt-vat').addEventListener('change', render);
    render();
  })();

  /* ---------- 6. Simple Ledger ---------- */
  (function () {
    var entries = store.get('ledger', []);
    function save() { store.set('ledger', entries); }
    function render() {
      var bal = 0, tin = 0, tout = 0;
      var sorted = entries.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      $('lg-rows').innerHTML = sorted.map(function (e) {
        var amt = Number(e.amount) || 0;
        if (e.type === 'in') { bal += amt; tin += amt; } else { bal -= amt; tout += amt; }
        var i = entries.indexOf(e);
        return '<tr><td>' + esc(e.date) + '</td><td>' + esc(e.desc) + '</td>' +
          '<td style="color:var(--ok)">' + (e.type === 'in' ? fmt(amt) : '') + '</td>' +
          '<td style="color:var(--warn)">' + (e.type === 'out' ? fmt(amt) : '') + '</td>' +
          '<td>' + fmt(bal) + '</td><td class="no-print"><button class="warn" data-del="' + i + '">Delete</button></td></tr>';
      }).join('') || '<tr><td colspan="6" style="color:var(--muted)">No entries yet.</td></tr>';
      $('lg-summary').innerHTML = 'Money in: <strong style="color:var(--ok)">' + fmt(tin) + '</strong> SAR &nbsp;&middot;&nbsp; Money out: <strong style="color:var(--warn)">' + fmt(tout) + '</strong> SAR &nbsp;&middot;&nbsp; Balance: <span class="big-num">' + fmt(bal) + '</span> SAR';
    }
    $('lg-add').addEventListener('click', function () {
      var e = { date: $('lg-date').value || today(), desc: $('lg-desc').value.trim(), type: $('lg-type').value, amount: Number($('lg-amount').value) };
      if (!e.desc || !(e.amount > 0)) { alert('Description and a positive amount are required.'); return; }
      entries.push(e); save(); render();
      $('lg-desc').value = ''; $('lg-amount').value = '';
    });
    $('lg-rows').addEventListener('click', function (e) {
      var i = e.target.getAttribute('data-del');
      if (i !== null) { entries.splice(Number(i), 1); save(); render(); }
    });
    $('lg-export').addEventListener('click', function () {
      var csv = 'Date,Description,Type,Amount\n' + entries.map(function (e) {
        return [e.date, '"' + String(e.desc).replace(/"/g, '""') + '"', e.type, e.amount].join(',');
      }).join('\n');
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = 'ledger.csv'; a.click();
    });
    $('lg-date').value = today(); render();
  })();

  /* ---------- 7. Invoice Generator ---------- */
  (function () {
    var items = [];
    $('in-date').value = today();
    function render() {
      var sub = items.reduce(function (s, l) { return s + l.qty * l.price; }, 0);
      var vat = sub * 0.15;
      $('in-preview').innerHTML =
        '<div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px">' +
        '<div><h3>INVOICE</h3><p style="color:var(--muted);font-size:14px">From: ' + esc($('in-from').value) + '</p></div>' +
        '<div style="text-align:right;font-size:14px;color:var(--muted)">' + esc($('in-num').value) + '<br>' + esc($('in-date').value) + '</div></div>' +
        '<p style="font-size:14px;margin-bottom:10px">Bill to: <strong>' + esc($('in-to').value || '—') + '</strong></p>' +
        '<table><thead><tr><th>Description</th><th>Qty</th><th>Unit (SAR)</th><th>Total (SAR)</th><th class="no-print"></th></tr></thead><tbody>' +
        (items.map(function (l, i) {
          return '<tr><td>' + esc(l.desc) + '</td><td>' + l.qty + '</td><td>' + fmt(l.price) + '</td><td>' + fmt(l.qty * l.price) + '</td>' +
            '<td class="no-print"><button class="warn" data-del="' + i + '">Remove</button></td></tr>';
        }).join('') || '<tr><td colspan="5" style="color:var(--muted)">No items yet.</td></tr>') +
        '</tbody><tfoot><tr><td colspan="3">Subtotal</td><td>' + fmt(sub) + '</td><td class="no-print"></td></tr>' +
        '<tr><td colspan="3">VAT (15%)</td><td>' + fmt(vat) + '</td><td class="no-print"></td></tr>' +
        '<tr class="total-row"><td colspan="3"><strong>Total due</strong></td><td><strong>' + fmt(sub + vat) + ' SAR</strong></td><td class="no-print"></td></tr></tfoot></table></div>';
    }
    $('in-add').addEventListener('click', function () {
      var l = { desc: $('in-desc').value.trim(), qty: Number($('in-qty').value) || 0, price: Number($('in-price').value) || 0 };
      if (!l.desc || l.qty <= 0) { alert('Description and quantity are required.'); return; }
      items.push(l); render();
      $('in-desc').value = ''; $('in-qty').value = 1; $('in-price').value = 0;
    });
    $('in-preview').addEventListener('click', function (e) {
      var i = e.target.getAttribute('data-del');
      if (i !== null) { items.splice(Number(i), 1); render(); }
    });
    ['in-from', 'in-to', 'in-num', 'in-date'].forEach(function (id) { $(id).addEventListener('input', render); });
    render();
  })();

  /* ---------- 8. Expense Tracker ---------- */
  (function () {
    var items = store.get('expenses', []);
    function save() { store.set('expenses', items); }
    function drawChart(totals) {
      var cv = $('ex-chart'), ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      var cats = Object.keys(totals);
      if (!cats.length) return;
      var max = Math.max.apply(null, cats.map(function (c) { return totals[c]; }));
      var bw = Math.min(80, (cv.width - 40) / cats.length - 16);
      cats.forEach(function (c, i) {
        var h = max ? (totals[c] / max) * 150 : 0;
        var x = 30 + i * ((cv.width - 40) / cats.length);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(x, 180 - h, bw, h);
        ctx.fillStyle = '#0f172a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(c, x + bw / 2, 198);
        ctx.fillText(fmt(totals[c]), x + bw / 2, 170 - h);
      });
    }
    function render() {
      var total = 0, totals = {};
      $('ex-rows').innerHTML = items.map(function (e, i) {
        var amt = Number(e.amount) || 0; total += amt;
        totals[e.cat] = (totals[e.cat] || 0) + amt;
        return '<tr><td>' + esc(e.date) + '</td><td>' + esc(e.cat) + '</td><td>' + esc(e.note || '—') + '</td><td>' + fmt(amt) + '</td>' +
          '<td class="no-print"><button class="warn" data-del="' + i + '">Delete</button></td></tr>';
      }).join('') || '<tr><td colspan="5" style="color:var(--muted)">No expenses yet.</td></tr>';
      $('ex-total').textContent = fmt(total);
      drawChart(totals);
    }
    $('ex-add').addEventListener('click', function () {
      var e = { date: $('ex-date').value || today(), cat: $('ex-cat').value, amount: Number($('ex-amount').value), note: $('ex-note').value.trim() };
      if (!(e.amount > 0)) { alert('A positive amount is required.'); return; }
      items.push(e); save(); render();
      $('ex-amount').value = ''; $('ex-note').value = '';
    });
    $('ex-rows').addEventListener('click', function (e) {
      var i = e.target.getAttribute('data-del');
      if (i !== null) { items.splice(Number(i), 1); save(); render(); }
    });
    $('ex-date').value = today(); render();
  })();

  /* ---------- 9. VAT Calculator ---------- */
  (function () {
    function calc() {
      var amt = Number($('vt-amount').value) || 0;
      var rate = Number($('vt-rate').value) || 0;
      var dir = $('vt-dir').value, net, vat, gross;
      if (dir === 'add') { net = amt; vat = amt * rate / 100; gross = amt + vat; }
      else { gross = amt; net = amt / (1 + rate / 100); vat = gross - net; }
      $('vt-result').innerHTML =
        'Net: <strong>' + fmt(net) + '</strong> SAR &nbsp;&middot;&nbsp; VAT (' + rate + '%): <strong>' + fmt(vat) + '</strong> SAR &nbsp;&middot;&nbsp; Gross: <span class="big-num">' + fmt(gross) + '</span> SAR';
    }
    ['vt-amount', 'vt-rate'].forEach(function (id) { $(id).addEventListener('input', calc); });
    $('vt-dir').addEventListener('change', calc);
    calc();
  })();

  /* ---------- 10. Currency Converter ---------- */
  (function () {
    function calc() {
      var amt = Number($('cc-amount').value) || 0;
      var sar = Number($('cc-r-sar').value) || 0, egp = Number($('cc-r-egp').value) || 0;
      var perUSD = { USD: 1, SAR: sar, EGP: egp };
      var from = $('cc-from').value, to = $('cc-to').value;
      if (!perUSD[from] || !perUSD[to]) { $('cc-result').textContent = 'Set valid rates first.'; return; }
      var out = amt / perUSD[from] * perUSD[to];
      $('cc-result').innerHTML = fmt(amt) + ' ' + from + ' = <span class="big-num">' + fmt(out) + '</span> ' + to +
        '<p class="hint">Sample rates: 1 USD = ' + sar + ' SAR = ' + egp + ' EGP. Update the rates from a current source before relying on this.</p>';
    }
    ['cc-amount', 'cc-r-sar', 'cc-r-egp'].forEach(function (id) { $(id).addEventListener('input', calc); });
    ['cc-from', 'cc-to'].forEach(function (id) { $(id).addEventListener('change', calc); });
    calc();
  })();

  /* ---------- 11. Work Order ---------- */
  (function () {
    $('wo-date').value = today();
    var fields = ['wo-num', 'wo-date', 'wo-customer', 'wo-phone', 'wo-appliance', 'wo-model', 'wo-fault', 'wo-work'];
    function render() {
      $('wo-preview').innerHTML =
        '<h3 style="margin-bottom:8px">Work Order ' + esc($('wo-num').value) + '</h3>' +
        '<p style="font-size:14px;color:var(--muted)">Date: ' + esc($('wo-date').value) + '</p>' +
        '<table style="margin-top:12px"><tbody>' +
        '<tr><th style="width:160px">Customer</th><td>' + esc($('wo-customer').value || '—') + '</td></tr>' +
        '<tr><th>Phone</th><td>' + esc($('wo-phone').value || '—') + '</td></tr>' +
        '<tr><th>Appliance</th><td>' + esc($('wo-appliance').value || '—') + ( $('wo-model').value ? ' (' + esc($('wo-model').value) + ')' : '' ) + '</td></tr>' +
        '<tr><th>Reported fault</th><td>' + esc($('wo-fault').value || '—') + '</td></tr>' +
        '<tr><th>Work agreed</th><td>' + esc($('wo-work').value || '—') + '</td></tr>' +
        '</tbody></table>' +
        '<div style="display:flex;gap:40px;margin-top:28px;font-size:14px">' +
        '<div>Technician signature: ______________________</div><div>Customer signature: ______________________</div></div>';
    }
    fields.forEach(function (id) { $(id).addEventListener('input', render); });
    render();
  })();

  route();
})();
