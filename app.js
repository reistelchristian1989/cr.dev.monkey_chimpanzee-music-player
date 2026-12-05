// --- EQUALIZER LOGIK (JavaScript Web Audio API) ---
const audioElement = document.getElementById('myAudio');
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let sourceNode, bassFilter, midFilter, highFilter;
let isAudioInitialized = false;

// Autoplay Steuerung
let isAudioAutoplay = true;

function toggleAudioAutoplay() {
    isAudioAutoplay = !isAudioAutoplay;
    const btn = document.getElementById('toggleAudioAutoplayBtn');
    if (btn) btn.innerText = `🔄 Audio Autoplay: ${isAudioAutoplay ? 'AN' : 'AUS'}`;
}

// Impressum Modal ohne Musik-Stopp
function openImpressumModal() {
    const modal = document.getElementById('impressumModal');
    if (modal) modal.style.display = 'block';
}

function closeImpressumModal() {
    const modal = document.getElementById('impressumModal');
    if (modal) modal.style.display = 'none';
}

if (audioElement) {
    audioElement.addEventListener('play', () => {
        if (!isAudioInitialized) {
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            sourceNode = audioCtx.createMediaElementSource(audioElement);

            // Filter erstellen für den Sound
            bassFilter = audioCtx.createBiquadFilter();
            bassFilter.type = 'lowshelf';
            bassFilter.frequency.setValueAtTime(200, audioCtx.currentTime);

            midFilter = audioCtx.createBiquadFilter();
            midFilter.type = 'peaking';
            midFilter.frequency.setValueAtTime(1500, audioCtx.currentTime);

            highFilter = audioCtx.createBiquadFilter();
            highFilter.type = 'highshelf';
            highFilter.frequency.setValueAtTime(3000, audioCtx.currentTime);

            // Verbindung herstellen: Quelle -> Bass -> Mitten -> Höhen -> Boxen
            sourceNode.connect(bassFilter);
            bassFilter.connect(midFilter);
            midFilter.connect(highFilter);
            highFilter.connect(audioCtx.destination);

            isAudioInitialized = true;
        }
    });
}

// Regler-Steuerung Verknüpfung
const bassRange = document.getElementById('bassRange');
const midRange = document.getElementById('midRange');
const highRange = document.getElementById('highRange');

if (bassRange) {
    bassRange.addEventListener('input', (e) => {
        if (bassFilter) bassFilter.gain.setValueAtTime(e.target.value, audioCtx.currentTime);
    });
}
if (midRange) {
    midRange.addEventListener('input', (e) => {
        if (midFilter) midFilter.gain.setValueAtTime(e.target.value, audioCtx.currentTime);
    });
}
if (highRange) {
    highRange.addEventListener('input', (e) => {
        if (highFilter) highFilter.gain.setValueAtTime(e.target.value, audioCtx.currentTime);
    });
}

function resetEqualizer() {
    if (bassRange) bassRange.value = 0;
    if (midRange) midRange.value = 0;
    if (highRange) highRange.value = 0;

    if (bassFilter) bassFilter.gain.setValueAtTime(0, audioCtx.currentTime);
    if (midFilter) midFilter.gain.setValueAtTime(0, audioCtx.currentTime);
    if (highFilter) highFilter.gain.setValueAtTime(0, audioCtx.currentTime);
}

// --- SPUL- UND SKIP-FUNKTIONEN FÜR AUDIO ---
function seekAudio(seconds) {
    if (audioElement) {
        audioElement.currentTime += seconds;
        refreshAudioTicker();
    }
}

function skipAudio(direction) {
    let newIndex = currentAudioIndex + direction;
    if (newIndex >= 0 && newIndex < loadedTracks.length) {
        playAudioTrack(newIndex);
    }
}

// --- MUSIC PLAYLIST SPEICHER-FUNKTION (LOCAL STORAGE) ---
function savePlaylist() {
    const input = document.getElementById('trackinput');
    if (!input) return;
    const playlistName = input.value.trim();
    if (!playlistName) return;

    let savedPlaylists = JSON.parse(localStorage.getItem('myMusicPlaylists')) || [];

    const newPlaylist = {
        name: playlistName,
        songs: loadedTracks.map(t => t.name)
    };

    savedPlaylists.push(newPlaylist);
    localStorage.setItem('myMusicPlaylists', JSON.stringify(savedPlaylists));

    input.value = '';
    loadPlaylistManager();

    alert(
        `Musik-Playlist "${playlistName}" erfolgreich gespeichert!\n\n` +
        "1. Klicke einfach auf den Namen deiner Playlist im 'Music Playlist Manager', um die Playlist zu aktivieren.\n" +
        "2. Über das Papierkorb-Symbol ganz rechts kannst du die Playlist jederzeit wieder löschen.\n" +
        "3. Sollten Dateien fehlen, wähle sie vorher über 'Dateien auswählen' aus."
    );
}

function deletePlaylist(index) {
    let savedPlaylists = JSON.parse(localStorage.getItem('myMusicPlaylists')) || [];
    const name = typeof savedPlaylists[index] === 'string' ? savedPlaylists[index] : savedPlaylists[index].name;

    if (confirm(`Möchtest du die Musik-Playlist "${name}" wirklich löschen?`)) {
        savedPlaylists.splice(index, 1);
        localStorage.setItem('myMusicPlaylists', JSON.stringify(savedPlaylists));
        loadPlaylistManager();
    }
}

function loadPlaylistManager() {
    const listContainer = document.getElementById('playlistContainer');
    if (!listContainer) return;
    listContainer.innerHTML = '';
    let savedPlaylists = JSON.parse(localStorage.getItem('myMusicPlaylists')) || [];

    savedPlaylists.forEach((item, index) => {
        let li = document.createElement('li');
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';
        li.style.marginBottom = '5px';

        const name = typeof item === 'string' ? item : item.name;

        let nameSpan = document.createElement('span');
        nameSpan.innerText = `🎵 ${name}`;
        nameSpan.style.cursor = 'pointer';
        nameSpan.style.color = '#00ffcc';

        nameSpan.addEventListener('click', () => {
            if (loadedTracks.length > 0) {
                playAudioTrack(0);
                alert(`Musik-Playlist "${name}" geladen und wird gestartet!`);
            } else {
                alert(`Bitte lade zuerst deine Musik-Dateien über "Dateien auswählen" hoch, um die Playlist "${name}" abzuspielen.`);
            }
        });

        let deleteBtn = document.createElement('button');
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.title = 'Diese Playlist löschen';
        deleteBtn.style.padding = '4px 10px';
        deleteBtn.style.borderRadius = '14px';
        deleteBtn.style.fontSize = '12px';

        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deletePlaylist(index);
        });

        li.appendChild(nameSpan);
        li.appendChild(deleteBtn);
        listContainer.appendChild(li);
    });
}

loadPlaylistManager();

// --- MEHRERE MEDIEN-DATEIEN AUS DEM SPEICHER LADEN & SOFORT ABSPIELEN ---
const audioPicker = document.getElementById('audioFilePicker');
const audioPlaylistUI = document.getElementById('audioPlaylistUI');
let loadedTracks = [];
let currentAudioIndex = 0;

if (audioPicker) {
    audioPicker.addEventListener('change', (event) => {
        const files = Array.from(event.target.files || []);
        if (files.length === 0) return;

        const hadExistingTracks = loadedTracks.length > 0;
        const firstNewIndex = loadedTracks.length;

        for (let i = 0; i < files.length; i++) {
            loadedTracks.push(files[i]);
        }

        renderAudioPlaylist();

        if (!hadExistingTracks) {
            playAudioTrack(0);
        } else if (isAudioAutoplay) {
            playAudioTrack(firstNewIndex);
        } else {
            refreshAudioTicker();
        }
    });
}

function playAudioTrack(index) {
    if (index >= 0 && index < loadedTracks.length && audioElement) {
        currentAudioIndex = index;
        audioElement.src = URL.createObjectURL(loadedTracks[index]);
        audioElement.load();
        refreshAudioTicker();
        audioElement.play().then(() => {
            refreshAudioTicker();
        }).catch(() => {
            refreshAudioTicker();
        });
        renderAudioPlaylist();
    }
}

function renderAudioPlaylist() {
    if (!audioPlaylistUI) return;
    audioPlaylistUI.innerHTML = '';

    loadedTracks.forEach((track, index) => {
        let li = document.createElement('li');
        li.innerText = track.name;
        li.style.cursor = 'pointer';

        if (index === currentAudioIndex && audioElement && audioElement.src) {
            li.style.color = '#ff0000';
            li.style.fontWeight = 'bold';
        } else {
            li.style.color = '#00ffcc';
        }

        li.addEventListener('click', () => {
            playAudioTrack(index);
        });

        audioPlaylistUI.appendChild(li);
    });
}

if (audioElement) {
    audioElement.addEventListener('ended', () => {
        if (isAudioAutoplay && currentAudioIndex + 1 < loadedTracks.length) {
            playAudioTrack(currentAudioIndex + 1);
        }
    });
}

// ==========================================
// --- TICKER-ANZEIGE (TRACK-TITEL & ZEIT) ---
// ==========================================
const audioTickerText = document.getElementById('audioTickerText');
let lastAudioTickerPayload = '';

function formatTimecode(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const remSec = total % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(remSec).padStart(2, '0');
    if (hrs > 0) {
        return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
}

function refreshAudioTicker() {
    if (!audioElement || !audioTickerText) return;
    const track = loadedTracks[currentAudioIndex];
    const hasSource = Boolean(track || audioElement.getAttribute('src') || audioElement.currentSrc);
    const title = track ? track.name : 'KEIN TRACK GELADEN';
    const cur = formatTimecode(audioElement.currentTime);
    const dur = Number.isFinite(audioElement.duration) && audioElement.duration > 0 ? ` / ${formatTimecode(audioElement.duration)}` : '';
    const state = !hasSource ? 'BEREIT' : (audioElement.paused ? 'GELADEN / PAUSE' : 'PLAY');
    const payload = `🎵 [${state}] TITEL: ${title} // ZEIT: ${cur}${dur}`;

    if (lastAudioTickerPayload !== payload) {
        lastAudioTickerPayload = payload;
        audioTickerText.textContent = payload;
    }
}

if (audioElement) {
    ['loadstart', 'canplay', 'playing', 'play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach(ev => {
        audioElement.addEventListener(ev, refreshAudioTicker);
    });
}