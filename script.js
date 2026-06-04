// --- DANE I ZMIENNE ---
let zapisaneMecze = []; 
let aktualnyMatchId = null;
let team1Votes = 0;
let team2Votes = 0;

// --- FUNKCJE INTERFEJSU (UI) ---

// 1. Rysowanie listy meczów (używa danych ze zmiennej, więc jest błyskawiczne)
function renderujMecze() {
    const lista = document.getElementById('lista-meczow');
    if (!zapisaneMecze.length) return;

    lista.innerHTML = '';
    zapisaneMecze.forEach(mecz => {
        if (mecz.opponents.length === 2) {
            const d1 = mecz.opponents[0].opponent.name;
            const d2 = mecz.opponents[1].opponent.name;
            
            // Pobieramy aktualne głosy z localStorage
            const t1 = parseInt(localStorage.getItem(`votes_${mecz.id}_t1`)) || 0;
            const t2 = parseInt(localStorage.getItem(`votes_${mecz.id}_t2`)) || 0;
            const total = t1 + t2;
            const p1 = total ? Math.round((t1 / total) * 100) : 0;
            const p2 = total ? Math.round((t2 / total) * 100) : 0;

            const li = document.createElement('li');
            li.className = 'news-card'; 
            li.innerHTML = `
                <div style="font-size: 11px; color: #94a3b8; margin-bottom: 5px;">📅 ${new Date(mecz.begin_at).toLocaleString()}</div>
                <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                    <strong>${d1} <span style="color:#38bdf8">${p1}%</span></strong>
                    <span style="color:#94a3b8">VS</span>
                    <strong><span style="color:#ef4444">${p2}%</span> ${d2}</strong>
                </div>
                <div class="bar-container" style="height: 6px; margin-bottom: 15px; display: flex;">
                    <div style="width: ${p1}%; background: #38bdf8; transition: 0.3s;"></div>
                    <div style="width: ${p2}%; background: #ef4444; transition: 0.3s;"></div>
                </div>
                <button class="btn-primary" onclick="otworzPopup('${d1}', '${d2}', ${mecz.id})">Obstaw mecz</button>
            `;
            lista.appendChild(li);
        }
    });
}

// 2. Pobieranie danych z API (tylko raz przy starcie lub odświeżeniu)
async function pobierzDaneZAPI() {
    const apiKey = 'T_L2dyswEBXa0bybqYh6dr2E98ZHwrrl195ca6Y0wBF1zc6_gCE';
    const url = `https://api.pandascore.co/csgo/matches/upcoming?per_page=5&token=${apiKey}`;
    
    // ZMIANA: Używamy stabilnej bramki codetabs zamiast allorigins
    const proxy = `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`;

    try {
        const res = await fetch(proxy);
        zapisaneMecze = await res.json();
        renderujMecze();
    } catch (e) {
        document.getElementById('lista-meczow').innerHTML = 'Błąd połączenia z API.';
    }
}

// --- OBSŁUGA GŁOSOWANIA ---

function otworzPopup(d1, d2, id) {
    aktualnyMatchId = id;
    document.getElementById('voteTeam1').innerText = d1;
    document.getElementById('voteTeam2').innerText = d2;
    
    team1Votes = parseInt(localStorage.getItem(`votes_${id}_t1`)) || 0;
    team2Votes = parseInt(localStorage.getItem(`votes_${id}_t2`)) || 0;
    
    document.getElementById('popup').style.display = 'block';
    updatePopupUI();
}

function vote(team) {
    if (team === 'team1') team1Votes++; else team2Votes++;
    localStorage.setItem(`votes_${aktualnyMatchId}_t1`, team1Votes);
    localStorage.setItem(`votes_${aktualnyMatchId}_t2`, team2Votes);
    updatePopupUI();
}

function updatePopupUI() {
    let total = team1Votes + team2Votes;
    let p1 = total ? Math.round((team1Votes / total) * 100) : 0;
    let p2 = total ? Math.round((team2Votes / total) * 100) : 0;
    
    document.getElementById('bar1').style.width = p1 + '%';
    document.getElementById('bar1').innerText = p1 + '%';
    document.getElementById('bar2').style.width = p2 + '%';
    document.getElementById('bar2').innerText = p2 + '%';
    document.getElementById('result').innerText = `Oddano głosów: ${total}`;
}

function zamknijPopup() {
    document.getElementById('popup').style.display = 'none';
    renderujMecze(); // TO JEST KLUCZ: Odświeżamy listę błyskawicznie z pamięci
}

// --- NEWSY I START ---

// --- GENEROWANIE NEWSÓW Z PRAWDZIWEGO API (HLTV RSS) ---
// --- GENEROWANIE NEWSÓW (Bez rozwijania) ---
async function pobierzNewsy() {
    const container = document.getElementById('news-container');
    container.innerHTML = '<p style="text-align:center; color:#94a3b8;">Ładowanie najnowszych wiadomości z HLTV...</p>';

    try {
        const rssUrl = 'https://www.hltv.org/rss/news';
        const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;

        const odpowiedz = await fetch(apiUrl);
        const dane = await odpowiedz.json();

        if (dane.status !== 'ok') throw new Error('Błąd pobierania RSS');
        container.innerHTML = '';

        // Pobieramy 5 najświeższych artykułów
        const najnowsze = dane.items.slice(0, 5);

        najnowsze.forEach((item) => {
            const czystyTekst = item.description.replace(/(<([^>]+)>)/gi, "");

            const card = document.createElement('article');
            card.className = 'news-card';
            card.innerHTML = `
                <div style="font-size: 11px; color: #94a3b8; margin-bottom: 5px;">
                    📅 ${new Date(item.pubDate).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </div>
                <h3>${item.title}</h3>
                <div class="news-content" style="margin-bottom: 15px;">${czystyTekst}</div>
                
                <a href="${item.link}" target="_blank" style="color: #38bdf8; text-decoration: none; font-size: 14px; font-weight: bold; display: inline-block;">
                    Czytaj na HLTV ↗
                </a>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        container.innerHTML = '<p style="color:#ef4444; text-align:center;">Nie udało się załadować najnowszych wiadomości.</p>';
    }
}

async function pobierzRankingi() {
    const apiKey = 'T_L2dyswEBXa0bybqYh6dr2E98ZHwrrl195ca6Y0wBF1zc6_gCE';
    const listaDruzyn = document.getElementById('lista-druzyn');
    const listaZawodnikow = document.getElementById('lista-zawodnikow');
    const proxyBase = 'https://api.codetabs.com/v1/proxy?quest=';

    try {
        // Pobieranie Drużyn
        const urlDruzyny = `https://api.pandascore.co/csgo/teams?per_page=5&token=${apiKey}`;
        const resDruzyny = await fetch(proxyBase + encodeURIComponent(urlDruzyny));
        const druzyny = await resDruzyny.json();

        listaDruzyn.innerHTML = '';
        druzyny.forEach((druzyna, index) => {
            listaDruzyn.innerHTML += `<li><span class="rank">${index + 1}</span> ${druzyna.name}</li>`;
        });

        // Pobieranie Zawodników
        const urlZawodnicy = `https://api.pandascore.co/csgo/players?per_page=5&token=${apiKey}`;
        const resZawodnicy = await fetch(proxyBase + encodeURIComponent(urlZawodnicy));
        const zawodnicy = await resZawodnicy.json();

        listaZawodnikow.innerHTML = '';
        zawodnicy.forEach((zawodnik, index) => {
            listaZawodnikow.innerHTML += `<li><span class="rank">${index + 1}</span> ${zawodnik.name}</li>`;
        });

    } catch (error) {
        listaDruzyn.innerHTML = '<li style="color: #ef4444;">Błąd ładowania z API</li>';
        listaZawodnikow.innerHTML = '<li style="color: #ef4444;">Błąd ładowania z API</li>';
    }
}

// Event Listenery
document.getElementById('closeBtn').onclick = zamknijPopup;
document.getElementById('voteTeam1').onclick = () => vote('team1');
document.getElementById('voteTeam2').onclick = () => vote('team2');
document.getElementById('resetVotes').onclick = () => {
    localStorage.setItem(`votes_${aktualnyMatchId}_t1`, 0);
    localStorage.setItem(`votes_${aktualnyMatchId}_t2`, 0);
    team1Votes = 0; team2Votes = 0;
    updatePopupUI();
};

// Start aplikacji
pobierzNewsy();
pobierzDaneZAPI();
pobierzRankingi();