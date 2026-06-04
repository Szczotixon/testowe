let aktualnyMatchId = null;
let team1Votes = 0;
let team2Votes = 0;
let wszystkieMeczeData = [];

function pobierzGlosy(matchId) {
    const t1 = parseInt(localStorage.getItem(`votes_${matchId}_t1`)) || 0;
    const t2 = parseInt(localStorage.getItem(`votes_${matchId}_t2`)) || 0;
    const total = t1 + t2;
    return { p1: total ? Math.round((t1/total)*100) : 0, p2: total ? Math.round((t2/total)*100) : 0, t1, t2 };
}

function renderujListeMeczow() {
    const lista = document.getElementById('lista-wszystkich-meczow');
    lista.innerHTML = '';

    if (wszystkieMeczeData.length === 0) {
        lista.innerHTML = '<li class="news-card" style="text-align:center;">Brak zaplanowanych i rozegranych meczów na dziś i jutro.</li>';
        return;
    }

    wszystkieMeczeData.forEach(mecz => {
        if (mecz.opponents && mecz.opponents.length === 2) {
            const d1 = mecz.opponents[0].opponent.name;
            const d2 = mecz.opponents[1].opponent.name;
            const dataMeczu = new Date(mecz.begin_at);
            const formatDaty = dataMeczu.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

            let srodekHtml = '';
            let dolHtml = '';
            let statusTekst = '';

            // LOGIKA ZALEŻNA OD STATUSU MECZU
            if (mecz.status === 'finished') {
                statusTekst = '✅ Zakończony';
                
                // Wyciąganie wyniku z API
                let score1 = 0; let score2 = 0;
                if (mecz.results && mecz.results.length === 2) {
                    const id1 = mecz.opponents[0].opponent.id;
                    const id2 = mecz.opponents[1].opponent.id;
                    const res1 = mecz.results.find(r => r.team_id === id1);
                    const res2 = mecz.results.find(r => r.team_id === id2);
                    if(res1) score1 = res1.score;
                    if(res2) score2 = res2.score;
                }

                // Kolorowanie wygranego
                const color1 = score1 > score2 ? '#22c55e' : (score1 < score2 ? '#ef4444' : '#94a3b8');
                const color2 = score2 > score1 ? '#22c55e' : (score2 < score1 ? '#ef4444' : '#94a3b8');

                srodekHtml = `
                    <strong>${d1}</strong>
                    <div style="background: #0f172a; padding: 5px 15px; border-radius: 8px; font-weight: bold; font-size: 20px; letter-spacing: 2px;">
                        <span style="color: ${color1}">${score1}</span> : <span style="color: ${color2}">${score2}</span>
                    </div>
                    <strong>${d2}</strong>
                `;
                dolHtml = `<div style="text-align: center; color: #94a3b8; font-weight: bold; padding: 10px 0;">WYNIK KOŃCOWY</div>`;

            } else if (mecz.status === 'running') {
                statusTekst = '🔴 W Trakcie';
                srodekHtml = `
                    <strong>${d1}</strong>
                    <span style="color:#ef4444; font-weight: bold;">LIVE</span>
                    <strong>${d2}</strong>
                `;
                dolHtml = `<div style="text-align: center; color: #ef4444; font-weight: bold; padding: 10px 0;">MECZ TRWA...</div>`;

            } else {
                statusTekst = '⏳ Zaplanowany';
                const stats = pobierzGlosy(mecz.id);
                srodekHtml = `
                    <strong>${d1} <span style="color:#38bdf8; font-size:14px;">${stats.p1}%</span></strong>
                    <span style="color:#94a3b8; font-size:12px;">VS</span>
                    <strong><span style="color:#ef4444; font-size:14px;">${stats.p2}%</span> ${d2}</strong>
                `;
                dolHtml = `
                    <div class="bar-container" style="height: 6px; margin-bottom: 15px; display: flex;">
                        <div style="width: ${stats.p1}%; background: #38bdf8; transition: 0.3s;"></div>
                        <div style="width: ${stats.p2}%; background: #ef4444; transition: 0.3s;"></div>
                    </div>
                    <button class="btn-primary" onclick="otworzPopup('${d1}', '${d2}', ${mecz.id})">Obstaw ten mecz</button>
                `;
            }

            // Renderowanie pojedynczej karty
            const li = document.createElement('li');
            li.className = 'news-card';
            li.innerHTML = `
                <div style="font-size: 12px; color: #94a3b8; margin-bottom: 10px; text-align: center; border-bottom: 1px solid #334155; padding-bottom: 5px;">
                    📅 ${formatDaty} | ${statusTekst}
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; font-size: 18px;">
                    ${srodekHtml}
                </div>
                ${dolHtml}
            `;
            lista.appendChild(li);
        }
    });
}

// GŁÓWNA FUNKCJA POBIERAJĄCA I FILTRUJĄCA MECZE
async function pobierzMeczeNaDzisIJutro() {
    const apiKey = 'T_L2dyswEBXa0bybqYh6dr2E98ZHwrrl195ca6Y0wBF1zc6_gCE'; 
    const proxy = 'https://api.codetabs.com/v1/proxy?quest=';

    try {
        document.getElementById('lista-wszystkich-meczow').innerHTML = '<li class="news-card" style="text-align:center;">Pobieranie i analizowanie meczów...</li>';

        // 1. Pobieramy 10 ostatnich meczów (aby złapać te z dzisiejszego poranka)
        const resPast = await fetch(proxy + encodeURIComponent(`https://api.pandascore.co/csgo/matches/past?per_page=10&token=${apiKey}`));
        const past = await resPast.json();

        // 2. Pobieramy mecze, które trwają dokładnie w tej chwili
        const resRunning = await fetch(proxy + encodeURIComponent(`https://api.pandascore.co/csgo/matches/running?per_page=5&token=${apiKey}`));
        const running = await resRunning.json();

        // 3. Pobieramy 15 nadchodzących meczów (aby mieć dzisiejszy wieczór i jutro)
        const resUpcoming = await fetch(proxy + encodeURIComponent(`https://api.pandascore.co/csgo/matches/upcoming?per_page=15&token=${apiKey}`));
        const upcoming = await resUpcoming.json();

        // Łączymy wszystkie 3 listy w jedną dużą
        const wszystkie = [...running, ...upcoming, ...past];

        // Wyznaczamy "Dzisiaj od 00:00" oraz "Pojutrze o 00:00" (granica dla "jutro")
        const teraz = new Date();
        const dzisiajPoczatek = new Date(teraz.getFullYear(), teraz.getMonth(), teraz.getDate()); 
        const pojutrzePoczatek = new Date(teraz.getFullYear(), teraz.getMonth(), teraz.getDate() + 2); 

        // Filtracja
        const unikalneId = new Set();
        const przefiltrowane = wszystkie.filter(mecz => {
            // Usuwamy duplikaty (czasem API wyśle ten sam mecz na 2 listach)
            if (unikalneId.has(mecz.id)) return false;
            unikalneId.add(mecz.id);

            const dataMeczu = new Date(mecz.begin_at);
            // Zostawiamy TYLKO mecze od dzisiaj od północy do końca jutrzejszego dnia
            return dataMeczu >= dzisiajPoczatek && dataMeczu < pojutrzePoczatek;
        });

        // Sortujemy chronologicznie
        przefiltrowane.sort((a, b) => new Date(a.begin_at) - new Date(b.begin_at));

        wszystkieMeczeData = przefiltrowane;
        renderujListeMeczow();

    } catch (e) {
        document.getElementById('lista-wszystkich-meczow').innerHTML = '<li class="news-card" style="color:#ef4444; text-align:center;">API chwilowo niedostępne. Odśwież stronę.</li>';
    }
}

// LOGIKA POPUPA
function otworzPopup(d1, d2, id) {
    aktualnyMatchId = id;
    document.getElementById('voteTeam1').innerText = d1;
    document.getElementById('voteTeam2').innerText = d2;
    const stats = pobierzGlosy(id);
    team1Votes = stats.t1; team2Votes = stats.t2;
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
    let p1 = total ? Math.round((team1Votes/total)*100) : 0;
    let p2 = total ? Math.round((team2Votes/total)*100) : 0;
    document.getElementById('bar1').style.width = p1 + '%'; document.getElementById('bar1').innerText = p1 + '%';
    document.getElementById('bar2').style.width = p2 + '%'; document.getElementById('bar2').innerText = p2 + '%';
    document.getElementById('result').innerText = `Oddano głosów: ${total}`;
}

document.getElementById('closeBtn').onclick = () => {
    document.getElementById('popup').style.display = 'none';
    renderujListeMeczow();
};
document.getElementById('voteTeam1').onclick = () => vote('team1');
document.getElementById('voteTeam2').onclick = () => vote('team2');
document.getElementById('resetVotes').onclick = () => {
    localStorage.setItem(`votes_${aktualnyMatchId}_t1`, 0); localStorage.setItem(`votes_${aktualnyMatchId}_t2`, 0);
    team1Votes = 0; team2Votes = 0; updatePopupUI();
};

// Start 
pobierzMeczeNaDzisIJutro();