// ⚠️ यहाँ अपनी Google Web App URL लिंक पेस्ट करें[span_0](start_span)[span_0](end_span)
const API_URL = "https://script.google.com/macros/s/AKfycbzqZcD0Ibf6K_mT6wZX0LmDbfyFlIyZDbczmv1fxG2l7YojMyCBSn6txp7dGOsJkJLg7g/exec";

let financialChartInstance = null;
let statusChartInstance = null;

function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.sidebar-btn').forEach(el => el.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  document.getElementById('btn-' + tabId).classList.add('active');
  if (tabId === 'dashboard-tab') loadMetrics();
}

// 1. DASHBOARD INSIGHTS ENGINE
async function loadMetrics() {
  try {
    const response = await fetch(`${API_URL}?action=getMetrics`);
    const metrics = await response.json();
    
    document.getElementById('m-totalPatients').innerText = metrics.totalPatients;
    document.getElementById('m-activePatients').innerText = metrics.activePatients;
    document.getElementById('m-totalDue').innerText = '₹ ' + metrics.totalDue.toLocaleString('en-IN');
    document.getElementById('m-shortage').innerText = '₹ ' + metrics.shortage.toLocaleString('en-IN');

    // Renders ChartJS beautifully[span_1](start_span)[span_1](end_span)
    renderCharts(metrics.totalRevenue, metrics.totalDue, metrics.activePatients, metrics.dropoutPatients);
  } catch (error) {
    console.error("डेटा सिंक एरर:", error);
  }
}

function renderCharts(revenue, due, active, dropout) {
  const ctx1 = document.getElementById('financialChart').getContext('2d');
  const ctx2 = document.getElementById('statusChart').getContext('2d');

  if (financialChartInstance) financialChartInstance.destroy();
  if (statusChartInstance) statusChartInstance.destroy();

  // Chart A: Revenue vs Due
  financialChartInstance = new Chart(ctx1, {
    type: 'bar',
    data: {
      labels: ['कुल कलेक्शन', 'कुल बकाया (Due)'],
      datasets: [{
        label: 'अमाउंट (₹)',
        data: [revenue, due],
        backgroundColor: ['#00A896', '#F59E0B']
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  // Chart B: Patient Status
  statusChartInstance = new Chart(ctx2, {
    type: 'doughnut',
    data: {
      labels: ['सक्रिय मरीज', 'ड्रॉप-आउट मामले'],
      datasets: [{
        data: [active, dropout],
        backgroundColor: ['#10B981', '#EF4444']
      }]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

// 2. SEARCH PATENT (BY ID OR NAME) WITH RE-WRITE CAPABILITY
async function searchPatient() {
  const query = document.getElementById('search-input').value.trim();
  if(!query) return alert("कृपया नाम या आईडी लिखें!");
  
  const placeholder = document.getElementById('search-placeholder');
  const panel = document.getElementById('edit-panel');
  placeholder.innerText = "क्लाउड सर्वर से मरीज खोजा जा रहा है...";
  
  try {
    const response = await fetch(`${API_URL}?action=searchPatient&query=${encodeURIComponent(query)}`);
    const res = await response.json();
    
    if(!res.found) {
      placeholder.innerText = "❌ कोई रिकॉर्ड नहीं मिला!";
      panel.classList.add('hidden');
      return;
    }
    
    placeholder.classList.add('hidden');
    panel.classList.remove('hidden');
    
    document.getElementById('edit-row-index').value = res.rowIndex;
    document.getElementById('edit-patient-id').innerText = `ID: ${res.data.id}`;
    document.getElementById('edit-name').value = res.data.name;
    document.getElementById('edit-age').value = res.data.age;
    document.getElementById('edit-gender').value = res.data.gender;
    document.getElementById('edit-district').value = res.data.district;
    document.getElementById('edit-tehsil').value = res.data.tehsil;
    document.getElementById('edit-block').value = res.data.block;
    document.getElementById('edit-village').value = res.data.village;
    document.getElementById('edit-diagnosis').value = res.data.diagnosis;
    document.getElementById('edit-current-pain').value = res.data.currentPain;
    document.getElementById('edit-status').value = res.data.status;
    document.getElementById('edit-sessions').value = res.data.sessions;
    document.getElementById('edit-cost').value = res.data.packageCost;
    document.getElementById('edit-paid').value = res.data.amountPaid;
    
  } catch (error) {
    placeholder.innerText = "❌ सर्वर एरर!";
  }
}

// 3. POST MODIFIED UPDATES LIVE BACK TO DATABASE
async function updatePatientData() {
  const msg = document.getElementById('edit-msg');
  msg.className = "p-2 bg-yellow-100 text-yellow-800 text-center rounded block text-xs font-bold";
  msg.innerText = "संशोधन सुरक्षित किया जा रहा है...";
  
  const data = {
    action: "updatePatient",
    rowIndex: document.getElementById('edit-row-index').value,
    name: document.getElementById('edit-name').value,
    age: document.getElementById('edit-age').value,
    gender: document.getElementById('edit-gender').value,
    district: document.getElementById('edit-district').value,
    tehsil: document.getElementById('edit-tehsil').value,
    block: document.getElementById('edit-block').value,
    village: document.getElementById('edit-village').value,
    diagnosis: document.getElementById('edit-diagnosis').value,
    currentPain: document.getElementById('edit-current-pain').value,
    status: document.getElementById('edit-status').value,
    sessions: document.getElementById('edit-sessions').value,
    packageCost: document.getElementById('edit-cost').value,
    amountPaid: document.getElementById('edit-paid').value
  };

  const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(data) });
  const result = await res.json();
  if(result.success) {
    msg.className = "p-2 bg-green-100 text-green-800 text-center rounded block text-xs font-bold";
    msg.innerText = "🎉 डेटा मास्टर शीट में लाइव अपडेट हो गया!";
  }
}

// 4. DISPATCHERS FOR REGISTRATION, LOGS, AND ANTI-THEFT AUDIT
document.getElementById('regForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('reg-msg');
  msg.className = "mt-4 p-3 bg-gray-200 text-center block text-xs font-bold rounded-xl";
  msg.innerText = "डेटा भेजा जा रहा है...";

  const data = {
    action: "submitPatient",
    name: document.getElementById('reg-name').value,
    age: document.getElementById('reg-age').value,
    gender: document.getElementById('reg-gender').value,
    district: document.getElementById('reg-district').value,
    tehsil: document.getElementById('reg-tehsil').value,
    block: document.getElementById('reg-block').value,
    village: document.getElementById('reg-village').value,
    diagnosis: document.getElementById('reg-diagnosis').value,
    painScale: document.getElementById('reg-pain').value,
    sessions: document.getElementById('reg-sessions').value,
    packageCost: document.getElementById('reg-cost').value,
    amountPaid: document.getElementById('reg-paid').value
  };

  const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(data) });
  const result = await res.json();
  if(result.success) {
    msg.className = "mt-4 p-3 bg-green-100 text-green-800 text-center block text-xs font-bold rounded-xl";
    msg.innerText = `मरीज पंजीकृत! यूनिक आईडी: ${result.id}`;
    document.getElementById('regForm').reset();
  }
});

document.getElementById('logForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('log-msg');
  msg.className = "mt-4 p-3 bg-gray-200 text-center block text-xs font-bold rounded-xl";
  msg.innerText = "प्रोसेसिंग...";

  const data = {
    action: "submitLog",
    patientId: document.getElementById('log-id').value,
    particulars: document.getElementById('log-part').value,
    amount: document.getElementById('log-amt').value,
    paymentMode: document.getElementById('log-mode').value,
    therapist: document.getElementById('log-pt').value,
    staffName: document.getElementById('log-staff').value
  };

  const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(data) });
  const result = await res.json();
  if(result.success) {
    msg.className = "mt-4 p-3 bg-green-100 text-green-800 text-center block text-xs font-bold rounded-xl";
    msg.innerText = `अटेंडेंस & कलेक्शन सेव्ड! रसीद: ${result.receipt}`;
    document.getElementById('logForm').reset();
  }
});

document.getElementById('auditForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = document.getElementById('audit-msg');
  msg.className = "mt-4 p-3 bg-gray-200 text-center block text-xs font-bold rounded-xl";
  msg.innerText = "कैश काउंट मिलान जारी है...";

  const counts = [];
  document.querySelectorAll('.audit-count').forEach(input => counts.push(parseInt(input.value) || 0));

  const data = { action: "updateAudit", counts: counts };
  const res = await fetch(API_URL, { method: 'POST', body: JSON.stringify(data) });
  const result = await res.json();
  
  if(result.shortage === 0) {
    msg.className = "mt-4 p-3 bg-green-100 text-green-800 text-center block text-xs font-bold rounded-xl";
    msg.innerHTML = "🎉 कैश ऑडिट सफल! गल्ला सुरक्षित है।";
  } else {
    msg.className = "mt-4 p-3 bg-red-100 text-red-800 text-center block text-xs font-bold rounded-xl";
    msg.innerHTML = `⚠️ <strong>शॉर्टेज अलर्ट:</strong> ₹ ${result.shortage} का अंतर मिला!`;
  }
});

window.onload = function() { loadMetrics(); };