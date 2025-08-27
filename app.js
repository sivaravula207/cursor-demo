/* ThermoWatch Dashboard - Mock IoT logic, charts, and UI interactions */
(function () {
  'use strict';

  // ---------- State ----------
  const NUM_POINTS = 60; // last N points for trend charts
  const devices = [
    { id: 'dev-001', name: 'Boiler A', zone: 'Plant 1', temperature: 68.4, humidity: 34, status: 'ok', thresholdTemp: 85, sampleRate: 3 },
    { id: 'dev-002', name: 'Boiler B', zone: 'Plant 1', temperature: 72.1, humidity: 38, status: 'ok', thresholdTemp: 85, sampleRate: 4 },
    { id: 'dev-003', name: 'Freezer C', zone: 'Warehouse', temperature: -12.3, humidity: 40, status: 'ok', thresholdTemp: -5, sampleRate: 5 },
    { id: 'dev-004', name: 'Oven D', zone: 'Kitchen', temperature: 150.0, humidity: 20, status: 'warn', thresholdTemp: 180, sampleRate: 6 },
  ];

  const alerts = [];
  const tempHistory = [];
  const humHistory = [];
  const timeLabels = [];
  let selectedDeviceId = devices[0]?.id || null;

  // ---------- Elements ----------
  const views = {
    dashboard: document.getElementById('view-dashboard'),
    devices: document.getElementById('view-devices'),
    profile: document.getElementById('view-profile'),
    assets: document.getElementById('view-assets'),
    alerts: document.getElementById('view-alerts'),
  };
  const navButtons = Array.from(document.querySelectorAll('.nav-item'));
  const deviceListEl = document.getElementById('deviceList');
  const deviceDetailsEl = document.getElementById('deviceDetails');
  const kpiActiveEl = document.getElementById('kpi-active');
  const kpiAvgTempEl = document.getElementById('kpi-avg-temp');
  const kpiAlertsEl = document.getElementById('kpi-alerts');
  const alertListEl = document.getElementById('alertList');
  const alertFilterEl = document.getElementById('alertFilter');
  const toastsEl = document.getElementById('toasts');
  const notifyBadgeEl = document.getElementById('notifyBadge');
  const notifyBtn = document.getElementById('notifyBtn');

  const deviceSelectEl = document.getElementById('deviceSelect');
  const thresholdTempEl = document.getElementById('thresholdTemp');
  const sampleRateEl = document.getElementById('sampleRate');
  const configForm = document.getElementById('configForm');
  const resetConfigBtn = document.getElementById('resetConfig');

  // ---------- Charts ----------
  const tempCtx = document.getElementById('tempChart')?.getContext('2d');
  const humCtx = document.getElementById('humChart')?.getContext('2d');
  const chartOptions = {
    responsive: true,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { ticks: { maxTicksLimit: 6 }},
      y: { beginAtZero: false }
    }
  };
  const tempChart = new Chart(tempCtx, {
    type: 'line',
    data: { labels: timeLabels, datasets: [{ label: '°C', borderColor: '#f97316', backgroundColor: 'rgba(249, 115, 22, 0.15)', fill: true, data: tempHistory, tension: 0.3 }]},
    options: chartOptions
  });
  const humChart = new Chart(humCtx, {
    type: 'line',
    data: { labels: timeLabels, datasets: [{ label: '%', borderColor: '#2a6bb0', backgroundColor: 'rgba(42, 107, 176, 0.15)', fill: true, data: humHistory, tension: 0.3 }]},
    options: chartOptions
  });

  // ---------- UI Helpers ----------
  function setView(viewName) {
    Object.entries(views).forEach(([name, el]) => {
      if (el) el.classList.toggle('active', name === viewName);
    });
    navButtons.forEach(btn => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });
  }

  function formatTemp(temp) { return `${temp.toFixed(1)} °C`; }
  function formatHum(h) { return `${h.toFixed(0)} %`; }
  function nowLabel() {
    const d = new Date();
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
  }

  function clampHistory() {
    while (timeLabels.length > NUM_POINTS) timeLabels.shift();
    while (tempHistory.length > NUM_POINTS) tempHistory.shift();
    while (humHistory.length > NUM_POINTS) humHistory.shift();
  }

  function renderKPIs() {
    kpiActiveEl.textContent = String(devices.length);
    const avgTemp = devices.reduce((a, d) => a + d.temperature, 0) / devices.length;
    kpiAvgTempEl.textContent = `${avgTemp.toFixed(1)} °C`;
    const openAlerts = alerts.filter(a => a.status === 'open').length;
    kpiAlertsEl.textContent = String(openAlerts);
    notifyBadgeEl.textContent = String(openAlerts);
    notifyBadgeEl.hidden = openAlerts === 0;
  }

  function deviceStatusForTemp(device) {
    if (device.temperature >= device.thresholdTemp + 10) return 'crit';
    if (device.temperature >= device.thresholdTemp) return 'warn';
    return 'ok';
  }

  function renderDeviceList() {
    deviceListEl.innerHTML = '';
    devices.forEach(device => {
      const li = document.createElement('li');
      li.className = 'device-item';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', device.id === selectedDeviceId ? 'true' : 'false');

      const left = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'device-name';
      name.textContent = device.name;
      const meta = document.createElement('div');
      meta.className = 'device-meta';
      meta.textContent = `${device.zone} • ${formatTemp(device.temperature)} • ${formatHum(device.humidity)}`;
      left.appendChild(name);
      left.appendChild(meta);

      const right = document.createElement('div');
      const dot = document.createElement('span');
      dot.className = `status-dot status-${deviceStatusForTemp(device)}`;
      right.appendChild(dot);

      li.appendChild(left);
      li.appendChild(right);

      li.addEventListener('click', () => {
        selectedDeviceId = device.id;
        renderDeviceList();
        renderDeviceDetails();
      });

      deviceListEl.appendChild(li);
    });
  }

  function renderDeviceDetails() {
    const device = devices.find(d => d.id === selectedDeviceId) || devices[0];
    if (!device) {
      deviceDetailsEl.textContent = 'No device selected.';
      return;
    }
    deviceDetailsEl.innerHTML = `
      <div><span class="device-name">${device.name}</span> <span class="device-meta">(${device.zone})</span></div>
      <div>Temperature: <strong>${formatTemp(device.temperature)}</strong></div>
      <div>Humidity: <strong>${formatHum(device.humidity)}</strong></div>
      <div>Status: <span class="device-meta">${deviceStatusForTemp(device).toUpperCase()}</span></div>
      <div>Threshold: <strong>${device.thresholdTemp} °C</strong></div>
      <div>Sample Rate: <strong>${device.sampleRate}s</strong></div>
      <div><button class="secondary-btn" id="gotoConfigBtn">Adjust Threshold</button></div>
    `;
    const goto = document.getElementById('gotoConfigBtn');
    if (goto) {
      goto.addEventListener('click', () => {
        setView('devices');
        populateConfigForm();
      });
    }
  }

  function renderAssets() {
    const list = document.getElementById('assetList');
    list.innerHTML = '';
    const groups = devices.reduce((acc, d) => {
      acc[d.zone] = acc[d.zone] || [];
      acc[d.zone].push(d);
      return acc;
    }, {});
    Object.entries(groups).forEach(([zone, devs]) => {
      const li = document.createElement('li');
      li.className = 'asset-item';
      const left = document.createElement('div');
      left.innerHTML = `<strong>${zone}</strong><div class="device-meta">${devs.length} device(s)</div>`;
      const right = document.createElement('div');
      const avg = devs.reduce((a, d) => a + d.temperature, 0) / devs.length;
      right.innerHTML = `<span class="device-meta">Avg ${avg.toFixed(1)} °C</span>`;
      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  // ---------- Alerts ----------
  function pushAlert(device, severity, message) {
    const id = `alrt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    alerts.unshift({ id, deviceId: device.id, deviceName: device.name, severity, message, status: 'open', ts: new Date() });
    if (alerts.length > 200) alerts.pop();
    spawnToast(message, severity === 'crit' ? 'crit' : 'warn');
    renderAlerts();
    renderKPIs();
  }

  function clearAlert(alertId) {
    const a = alerts.find(x => x.id === alertId);
    if (a) a.status = 'cleared';
    renderAlerts();
    renderKPIs();
  }

  function renderAlerts() {
    const filt = alertFilterEl?.value || 'all';
    alertListEl.innerHTML = '';
    alerts.filter(a => filt === 'all' || a.status === filt).forEach(a => {
      const li = document.createElement('li');
      li.className = 'alert-item';
      const badge = document.createElement('span');
      badge.className = `alert-badge ${a.status === 'open' ? 'alert-open' : 'alert-cleared'}`;
      badge.textContent = a.status.toUpperCase();
      const main = document.createElement('div');
      main.innerHTML = `<strong>${a.deviceName}</strong> — ${a.message}<div class="device-meta">${a.ts.toLocaleTimeString()}</div>`;
      const actions = document.createElement('div');
      const btn = document.createElement('button');
      btn.className = 'secondary-btn';
      btn.textContent = a.status === 'open' ? 'Acknowledge' : 'Reopen';
      btn.addEventListener('click', () => {
        if (a.status === 'open') a.status = 'cleared'; else a.status = 'open';
        renderAlerts();
        renderKPIs();
      });
      actions.appendChild(btn);
      li.appendChild(badge); li.appendChild(main); li.appendChild(actions);
      alertListEl.appendChild(li);
    });
  }

  function spawnToast(text, type = 'ok') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = text;
    toastsEl.appendChild(el);
    setTimeout(() => { el.remove(); }, 3500);
  }

  // ---------- Config ----------
  function populateConfigForm() {
    deviceSelectEl.innerHTML = '';
    devices.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.id; opt.text = d.name;
      deviceSelectEl.appendChild(opt);
    });
    deviceSelectEl.value = selectedDeviceId || devices[0].id;
    const device = devices.find(d => d.id === deviceSelectEl.value);
    thresholdTempEl.value = device.thresholdTemp;
    sampleRateEl.value = device.sampleRate;
  }

  function handleConfigSubmit(e) {
    e.preventDefault();
    const d = devices.find(x => x.id === deviceSelectEl.value);
    if (!d) return;
    d.thresholdTemp = Number(thresholdTempEl.value);
    d.sampleRate = Number(sampleRateEl.value);
    spawnToast(`Saved config for ${d.name}`, 'ok');
    renderDeviceDetails();
  }

  function handleResetConfig() {
    populateConfigForm();
    spawnToast('Config reset', 'ok');
  }

  // ---------- Mock Data Update ----------
  function tick() {
    // Update devices according to sampleRate
    devices.forEach(d => {
      if (Date.now() % (d.sampleRate * 1000) < 100) {
        const drift = (Math.random() - 0.5) * 1.4;
        d.temperature = d.temperature + drift;
        d.humidity = Math.max(5, Math.min(95, d.humidity + (Math.random() - 0.5) * 2));
        d.status = deviceStatusForTemp(d);

        if (d.status === 'warn') {
          pushAlert(d, 'warn', `${d.name} reached threshold ${d.thresholdTemp} °C`);
        } else if (d.status === 'crit') {
          pushAlert(d, 'crit', `${d.name} exceeded threshold by 10 °C`);
        }
      }
    });

    // Add point to charts
    const avgTemp = devices.reduce((a, x) => a + x.temperature, 0) / devices.length;
    const avgHum = devices.reduce((a, x) => a + x.humidity, 0) / devices.length;
    timeLabels.push(nowLabel());
    tempHistory.push(Number(avgTemp.toFixed(2)));
    humHistory.push(Number(avgHum.toFixed(2)));
    clampHistory();

    tempChart.update();
    humChart.update();

    renderKPIs();
    renderDeviceList();
    renderDeviceDetails();
  }

  // ---------- Navigation ----------
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  notifyBtn?.addEventListener('click', () => {
    setView('alerts');
  });

  alertFilterEl?.addEventListener('change', renderAlerts);

  configForm?.addEventListener('submit', handleConfigSubmit);
  resetConfigBtn?.addEventListener('click', handleResetConfig);

  // ---------- Init ----------
  function init() {
    // Seed history
    for (let i = NUM_POINTS; i > 0; i--) {
      const t = new Date(Date.now() - i * 1000);
      timeLabels.push(`${t.getHours().toString().padStart(2, '0')}:${t.getMinutes().toString().padStart(2, '0')}:${t.getSeconds().toString().padStart(2, '0')}`);
      tempHistory.push(devices.reduce((a, d) => a + d.temperature, 0) / devices.length);
      humHistory.push(devices.reduce((a, d) => a + d.humidity, 0) / devices.length);
    }
    tempChart.update();
    humChart.update();

    renderKPIs();
    renderDeviceList();
    renderDeviceDetails();
    renderAssets();
    renderAlerts();
    populateConfigForm();

    setInterval(tick, 1000);
  }

  init();
})();