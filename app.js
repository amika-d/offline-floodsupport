// Placeholder URL - REPLACE THIS with actual Google Sheet CSV URL
const DATA_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSNlDSLWCCkRG8QKbBJKQ0XmNgOjcSkDfrwxHSXvecpWmuSQfFGP38dm6UJBmw9Jb_zw8Pmi3yHjaZw/pub?output=csv';

// Hardcoded Donation Data (Verified Nov 2025)
const verifiedDonations = [
    {
        org: "Govt. Disaster Relief Fund (Official)",
        bank: "Bank of Ceylon",
        branch: "Corporate Branch",
        acc_no: "2026450",
        note: "Official Presidential Fund (Nov 2025)",
        action: "Copy Account"
    },
    {
        org: "Sri Lanka Red Cross Society",
        bank: "Sampath Bank",
        branch: "Head Office",
        acc_no: "092910000286",
        note: "Ref: 'Flood Relief 2025'",
        action: "Copy Account"
    }
];

// Hardcoded Emergency Data
const emergencyData = [
    { name: "DMC Emergency", number: "117", label: "Report Disaster" },
    { name: "Boat Rescue (Navy HQ)", number: "011-2445368", label: "Request Boat/Rescue" },
    { name: "Police Emergency", number: "011-2421111", label: "Police Ops Room" },
    { name: "Ambulance", number: "1990", label: "Medical Emergency" }
];

// State
let allData = [];
let currentTab = 'needs'; // 'needs', 'offers', 'donate', 'emergency'

// DOM Elements
const listContainer = document.getElementById('list-container');
const searchInput = document.getElementById('search-input');
const statusIndicator = document.getElementById('connection-status');
const lastUpdatedEl = document.getElementById('last-updated');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    updateConnectionStatus();

    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
});

function updateConnectionStatus() {
    if (navigator.onLine) {
        statusIndicator.textContent = 'Online';
        statusIndicator.className = 'status-online';
        statusIndicator.style.color = 'green';
    } else {
        statusIndicator.textContent = 'Offline';
        statusIndicator.className = 'status-offline';
        statusIndicator.style.color = 'red';
    }
}

function switchTab(tab) {
    currentTab = tab;

    // Update UI
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');

    if (tab === 'donate') {
        renderDonations();
        searchInput.style.display = 'none';
    } else if (tab === 'emergency') {
        renderEmergency();
        searchInput.style.display = 'none';
    } else {
        searchInput.style.display = 'block';
        renderList();
    }
}

async function loadData() {
    try {
        // Try network first
        const response = await fetch(DATA_URL);
        if (!response.ok) throw new Error('Network response was not ok');
        const csvText = await response.text();

        // Parse and save
        allData = parseCSV(csvText);
        localStorage.setItem('floodData', JSON.stringify(allData));
        localStorage.setItem('lastUpdated', new Date().toLocaleString());

        renderList();
        updateLastUpdated();

    } catch (error) {
        console.log('Fetch failed, trying cache/localStorage', error);

        // Fallback to localStorage
        const cachedData = localStorage.getItem('floodData');
        if (cachedData) {
            allData = JSON.parse(cachedData);
            renderList();
            updateLastUpdated();
        } else {
            listContainer.innerHTML = '<div class="loading">No data available offline. Please connect to internet once.</div>';
        }
    }
}

function updateLastUpdated() {
    const time = localStorage.getItem('lastUpdated');
    if (time) {
        lastUpdatedEl.textContent = `Last updated: ${time}`;
    }
}

function parseCSV(text) {
    // Expected columns: Type, Category, Item, Location, Contact, Status
    const lines = text.split('\n');
    const data = [];

    // Skip header row if exists
    const startIndex = lines[0].toLowerCase().includes('item') ? 1 : 0;

    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const parts = line.split(',');
        if (parts.length >= 5) {
            data.push({
                type: parts[0].trim().toLowerCase(), // 'needs' or 'offers'
                category: parts[1].trim(),
                item: parts[2].trim(),
                location: parts[3].trim(),
                phone: parts[4].trim(),
                status: parts[5] ? parts[5].trim() : ''
            });
        }
    }
    return data;
}

function renderList() {
    const query = searchInput.value.toLowerCase();
    listContainer.innerHTML = '';

    const filtered = allData.filter(row => {
        const matchesTab = row.type === currentTab;
        const matchesSearch = row.item.toLowerCase().includes(query) ||
            row.location.toLowerCase().includes(query);
        return matchesTab && matchesSearch;
    });

    if (filtered.length === 0) {
        listContainer.innerHTML = '<div class="loading">No items found.</div>';
        return;
    }

    filtered.forEach(row => {
        const card = document.createElement('div');
        const isRescue = row.category.toLowerCase().includes('rescue') || row.category.toLowerCase().includes('boat');
        card.className = `card ${row.type} ${isRescue ? 'rescue-highlight' : ''}`;

        const whatsappText = encodeURIComponent(`URGENT: Need ${row.item} at ${row.location}. Contact: ${row.phone}. via FloodLite`);
        const whatsappLink = `whatsapp://send?text=${whatsappText}`;

        card.innerHTML = `
            <div class="card-info">
                <span class="item-name">
                    ${isRescue ? '<span class="tag rescue">RESCUE</span>' : ''}
                    ${row.category.toLowerCase().includes('boat') ? '<span class="tag boat">BOAT</span>' : ''}
                    ${row.item}
                </span>
                <span class="item-location">📍 ${row.location}</span>
            </div>
            <div>
                <a href="tel:${row.phone}" class="call-btn">📞 Call</a>
                <a href="${whatsappLink}" class="whatsapp-btn">Share</a>
            </div>
        `;

        listContainer.appendChild(card);
    });
}

function filterList() {
    if (currentTab === 'donate' || currentTab === 'emergency') return;
    renderList();
}

function renderEmergency() {
    listContainer.innerHTML = '';

    emergencyData.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card emergency';

        card.innerHTML = `
            <div class="card-info">
                <span class="item-name">${item.name}</span>
                <span class="account-number">${item.number}</span>
            </div>
            <a href="tel:${item.number}" class="call-btn">${item.label}</a>
        `;

        listContainer.appendChild(card);
    });
}

function renderDonations() {
    listContainer.innerHTML = '';

    // Warning Banner
    const banner = document.createElement('div');
    banner.className = 'warning-banner';
    banner.textContent = '⚠ These are the ONLY officially verified accounts. Do not transfer money to personal bank accounts found on social media.';
    listContainer.appendChild(banner);

    verifiedDonations.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card donate';

        card.innerHTML = `
            <div class="card-info">
                <span class="item-name">${item.org}</span>
                
                <div>${item.bank} - ${item.branch}</div>
                <span class="account-number">${item.acc_no}</span>
                ${item.note ? `<div style="font-size:0.9rem; font-style:italic;">${item.note}</div>` : ''}
                
                <button class="copy-btn" onclick="copyToClipboard('${item.acc_no}')">Copy Account</button>
            </div>
        `;

        listContainer.appendChild(card);
    });
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast();
    }).catch(err => {
        console.error('Failed to copy: ', err);
        // Fallback for older browsers or non-secure contexts if needed, 
        // but navigator.clipboard is standard for modern PWAs.
        alert('Account: ' + text);
    });
}

function showToast() {
    const toast = document.getElementById('toast');
    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}
