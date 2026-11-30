const { createApp, ref, computed, onMounted } = Vue;

createApp({
    setup() {
        const currentTab = ref('road-to-world');
        const mobileMenuOpen = ref(false);
        const openSettingsModal = ref(false);

        const tabs = [
            { id: 'road-to-world', name: 'Road to World', shortName: 'Road to World', icon: '🌐' },
            { id: 'base-team', name: 'Base Team', shortName: 'Base Team', icon: '👥' },
            { id: 'base-region', name: 'Base Region', shortName: 'Base Region', icon: '🌍' },
            { id: 'workflow', name: 'Alur Season & Turnamen', shortName: 'Alur Season', icon: '🔄' },
            { id: 'trophies-history', name: 'Riwayat Trofi', shortName: 'Trofi', icon: '🏆' },
            { id: 'tournaments', name: 'Turnamen & Bagan', shortName: 'Turnamen', icon: '📊' },
        ];

        // State data
        const stats = ref({});
        const teams = ref([]);
        const regions = ref([]);
        const tournaments = ref([]);
        const roadData = ref({ m_championship: { slots: [] }, msl_championship: { slots: [] } });
        const selectedTournamentData = ref(null);
        const trophiesHistory = ref([]);
        const selectedTeamForCabinet = ref(null);

        // Filters
        const selectedRegionFilter = ref('');
        const selectedTeamSeasonFilter = ref('');
        const seasonalTeams = ref([]);
        const selectedRegionSeasonFilter = ref('');
        const seasonalRegions = ref([]);
        const tournamentCategoryTab = ref('NATIONAL'); // 'NATIONAL' | 'INTERNATIONAL'
        const nationalRegionTab = ref('ALL'); // 'ALL' | 'AM' | 'ID' | 'MEA' | 'MY' | 'PEL' | 'PH' | 'SEA'
        const internationalTypeTab = ref('ALL'); // 'ALL' | 'MSL' | 'M_SERIES'
        const tournamentSeasonFilter = ref('');
        const selectedTrophySeasonFilter = ref('');
        const selectedSeasonWorkflow = ref(4);

        // Tournament Modal States
        const tournamentModalView = ref('bracket'); // 'bracket' | 'list'
        const tournamentModalStage = ref('PLAYOFF'); // 'PLAYOFF' | 'SWISS'
        const editingMatch = ref(null);
        const matchEditForm = ref({
            score1: 0,
            score2: 0,
            winner_id: '',
            status: 'COMPLETED'
        });

        // Manual Swiss Match Creation State
        const showCreateSwissMatchModal = ref(false);
        const swissMatchForm = ref({
            round_name: 'Round 1',
            bracket_type: 'Pool 0-0 (BO1)',
            team1_id: '',
            team2_id: '',
            score1: null,
            score2: null,
            winner_id: '',
            status: 'PENDING',
            match_order: null
        });

        // Finish Tournament Form & Podium Edit State
        const showPodiumEdit = ref(false);
        const finishForm = ref({
            winner_id: '',
            runner_up_id: '',
            third_place_id: '',
            fourth_place_id: ''
        });

        // Workflow state
        const workflowData = ref({
            season: 4,
            current_phase: 1,
            phase_name: 'Fase 1: MPL Regional',
            all_mpl_done: false,
            mpl_completed_count: 6,
            msl_done: false,
            can_start_msl: false,
            m_done: false,
            can_start_m: false,
            can_start_next_season: false
        });

        // Settings Form
        const settingsForm = ref({
            msl_extra_slot_rule: 'defending_m_champ_region',
            msl_extra_team: 'DK'
        });

        const availableSeasons = computed(() => {
            const maxS = Math.max(stats.value?.active_season || 4, 4);
            return Array.from({ length: maxS }, (_, i) => i + 1);
        });

        // API Fetchers
        const fetchStats = async () => {
            try {
                const res = await fetch('/api/stats');
                stats.value = await res.json();
            } catch (e) {
                console.error("Error fetching stats:", e);
            }
        };

        const fetchTeams = async () => {
            try {
                const res = await fetch('/api/teams');
                teams.value = await res.json();
            } catch (e) {
                console.error("Error fetching teams:", e);
            }
        };

        const fetchSeasonalTeams = async () => {
            if (!selectedTeamSeasonFilter.value) {
                seasonalTeams.value = [];
                return;
            }
            try {
                const res = await fetch(`/api/teams?season=${selectedTeamSeasonFilter.value}`);
                seasonalTeams.value = await res.json();
            } catch (e) {
                console.error("Error fetching seasonal teams:", e);
            }
        };

        const setTeamSeasonFilter = async (seasonVal) => {
            selectedTeamSeasonFilter.value = seasonVal;
            await fetchSeasonalTeams();
        };

        const fetchRegions = async () => {
            try {
                const res = await fetch('/api/regions');
                regions.value = await res.json();
            } catch (e) {
                console.error("Error fetching regions:", e);
            }
        };

        const fetchSeasonalRegions = async () => {
            if (!selectedRegionSeasonFilter.value) {
                seasonalRegions.value = [];
                return;
            }
            try {
                const res = await fetch(`/api/regions?season=${selectedRegionSeasonFilter.value}`);
                seasonalRegions.value = await res.json();
            } catch (e) {
                console.error("Error fetching seasonal regions:", e);
            }
        };

        const setRegionSeasonFilter = async (seasonVal) => {
            selectedRegionSeasonFilter.value = seasonVal;
            await fetchSeasonalRegions();
        };

        const fetchTournaments = async () => {
            try {
                const res = await fetch('/api/tournaments');
                tournaments.value = await res.json();
            } catch (e) {
                console.error("Error fetching tournaments:", e);
            }
        };

        const fetchRoadToWorld = async () => {
            try {
                const res = await fetch('/api/road-to-world');
                roadData.value = await res.json();
                if (roadData.value.settings) {
                    settingsForm.value.msl_extra_slot_rule = roadData.value.settings.msl_extra_slot_rule || 'defending_m_champ_region';
                    settingsForm.value.msl_extra_team = roadData.value.settings.msl_extra_team || 'DK';
                }
            } catch (e) {
                console.error("Error fetching road to world:", e);
            }
        };

        const fetchTrophiesHistory = async () => {
            try {
                const res = await fetch('/api/trophies/history');
                trophiesHistory.value = await res.json();
            } catch (e) {
                console.error("Error fetching trophies history:", e);
            }
        };

        const fetchWorkflowStatus = async () => {
            try {
                const res = await fetch(`/api/season-workflow/${selectedSeasonWorkflow.value}`);
                if (res.ok) {
                    workflowData.value = await res.json();
                }
            } catch (e) {
                console.error("Error fetching workflow status:", e);
            }
        };

        const refreshAll = async () => {
            await Promise.all([
                fetchStats(),
                fetchTeams(),
                fetchSeasonalTeams(),
                fetchRegions(),
                fetchSeasonalRegions(),
                fetchTournaments(),
                fetchRoadToWorld(),
                fetchTrophiesHistory(),
                fetchWorkflowStatus()
            ]);
        };

        const selectTournament = async (tournamentId) => {
            try {
                const res = await fetch(`/api/tournaments/${tournamentId}`);
                selectedTournamentData.value = await parseApiResponse(res);
                tournamentModalStage.value = 'PLAYOFF';
                tournamentModalView.value = 'bracket';
                showPodiumEdit.value = (selectedTournamentData.value.status === 'ONGOING');
                finishForm.value = {
                    winner_id: selectedTournamentData.value.winner_id || '',
                    runner_up_id: selectedTournamentData.value.runner_up_id || '',
                    third_place_id: selectedTournamentData.value.third_place_id || '',
                    fourth_place_id: selectedTournamentData.value.fourth_place_id || ''
                };
            } catch (e) {
                console.error("Error fetching tournament details:", e);
            }
        };

        const getAvailableTeamsForTournament = (tourney) => {
            if (!tourney) return teams.value;
            if (tourney.region_id && tourney.region_id !== 'GLOBAL') {
                return teams.value.filter(t => t.region_id === tourney.region_id);
            }
            return teams.value;
        };

        const submitFinishTournament = async () => {
            if (!selectedTournamentData.value) return;
            try {
                const res = await fetch(`/api/tournaments/${selectedTournamentData.value.id}/finish`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(finishForm.value)
                });
                const data = await parseApiResponse(res);
                alert(data.message);
                showPodiumEdit.value = false;
                await refreshAll();
                await selectTournament(selectedTournamentData.value.id);
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const openEditMatchModal = (m) => {
            editingMatch.value = m;
            matchEditForm.value = {
                team1_id: m.team1_id || '',
                team2_id: m.team2_id || '',
                score1: m.score1 !== null ? m.score1 : 0,
                score2: m.score2 !== null ? m.score2 : 0,
                winner_id: m.winner_id || '',
                status: m.status || 'COMPLETED',
                round_name: m.round_name || '',
                bracket_type: m.bracket_type || ''
            };
        };

        const onScoreInputAutoWinner = () => {
            if (!editingMatch.value) return;
            const s1 = parseInt(matchEditForm.value.score1);
            const s2 = parseInt(matchEditForm.value.score2);
            const t1 = matchEditForm.value.team1_id;
            const t2 = matchEditForm.value.team2_id;
            if (!isNaN(s1) && !isNaN(s2)) {
                if (s1 > s2) matchEditForm.value.winner_id = t1;
                else if (s2 > s1) matchEditForm.value.winner_id = t2;
                else matchEditForm.value.winner_id = '';
            }
        };

        const onTeamSelectChange = () => {
            onScoreInputAutoWinner();
        };

        const getRegionalTeamsForCurrentTournament = computed(() => {
            if (!selectedTournamentData.value) return teams.value;
            const reg = selectedTournamentData.value.region_id;
            if (reg && reg !== 'GLOBAL') {
                return teams.value.filter(t => t.region_id === reg);
            }
            return teams.value;
        });

        const getTeamObject = (teamId) => {
            if (!teamId) return null;
            return teams.value.find(t => t.id === teamId) || null;
        };

        const getTeamDisplayName = (teamId) => {
            if (!teamId) return 'Pilih Tim / TBD';
            const t = teams.value.find(tm => tm.id === teamId);
            return t ? `${t.name} (${t.id})` : teamId;
        };

        const COUNTRY_NAMES = {
            id: 'Indonesia',
            ph: 'Filipina',
            my: 'Malaysia',
            us: 'Amerika Serikat',
            br: 'Brasil',
            fr: 'Prancis',
            rs: 'Serbia',
            tr: 'Turki',
            gb: 'Inggris (UK)',
            de: 'Jerman',
            sa: 'Arab Saudi',
            ua: 'Ukraina',
            kr: 'Korea Selatan',
            cn: 'Tiongkok',
            mn: 'Mongolia',
            mm: 'Myanmar',
            kh: 'Kamboja',
            sg: 'Singapura',
            th: 'Thailand',
            vn: 'Vietnam',
            bn: 'Brunei Darussalam'
        };

        const getTeamCountryCode = (teamOrId) => {
            if (!teamOrId) return '';
            if (typeof teamOrId === 'object') {
                if (teamOrId.country_code) return teamOrId.country_code;
                const tid = teamOrId.id || teamOrId.team_id;
                const found = getTeamObject(tid);
                return found?.country_code || '';
            }
            const found = getTeamObject(teamOrId);
            return found?.country_code || '';
        };

        const getTeamFlagUrl = (teamOrId) => {
            const cc = getTeamCountryCode(teamOrId);
            return cc ? `/static/flags/${cc}.svg` : null;
        };

        const getTeamCountryName = (teamOrId) => {
            const cc = getTeamCountryCode(teamOrId);
            return cc ? (COUNTRY_NAMES[cc] || cc.toUpperCase()) : '';
        };

        const generateQualifiers = async (tournamentId) => {
            try {
                const res = await fetch(`/api/tournaments/${tournamentId}/generate-mpl-qualifiers`, { method: 'POST' });
                const data = await res.json();
                if (!res.ok) throw new Error(data.detail || "Gagal menambahkan babak kualifikasi");
                alert(data.message);
                await selectTournament(tournamentId);
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const saveMatchScore = async () => {
            if (!editingMatch.value) return;
            try {
                if (matchEditForm.value.winner_id) {
                    if (matchEditForm.value.winner_id === matchEditForm.value.team1_id) {
                        matchEditForm.value.loser_id = matchEditForm.value.team2_id;
                    } else if (matchEditForm.value.winner_id === matchEditForm.value.team2_id) {
                        matchEditForm.value.loser_id = matchEditForm.value.team1_id;
                    }
                }
                const res = await fetch(`/api/matches/${editingMatch.value.id}/update`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(matchEditForm.value)
                });
                const data = await parseApiResponse(res);
                editingMatch.value = null;
                if (data.message) {
                    alert(data.message);
                }
                if (selectedTournamentData.value) {
                    await selectTournament(selectedTournamentData.value.id);
                }
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const deleteMatch = async (matchId) => {
            if (!matchId) return;
            if (!confirm("Yakin ingin menghapus pertandingan ini? Tindakan ini tidak dapat dibatalkan.")) return;
            try {
                const res = await fetch(`/api/matches/${matchId}`, {
                    method: 'DELETE'
                });
                const data = await parseApiResponse(res);
                alert(data.message || "Pertandingan berhasil dihapus!");
                editingMatch.value = null;
                if (selectedTournamentData.value) {
                    await selectTournament(selectedTournamentData.value.id);
                }
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const openCreateSwissMatchModal = (roundNum) => {
            let rName = 'Round 1';
            let bType = 'Pool 0-0 (BO1)';
            if (roundNum === 2) {
                rName = 'Round 2 (High)';
                bType = 'Pool 1-0 (BO1)';
            } else if (roundNum === 3) {
                rName = 'Round 3 (High)';
                bType = 'Pool 2-0 (BO3)';
            } else if (roundNum === 4) {
                rName = 'Round 4 (High)';
                bType = 'Pool 2-1 (BO3)';
            } else if (roundNum === 5) {
                rName = 'Round 5 (Decider)';
                bType = 'Pool 2-2 (BO3)';
            }
            swissMatchForm.value = {
                round_name: rName,
                bracket_type: bType,
                team1_id: '',
                team2_id: '',
                score1: null,
                score2: null,
                winner_id: '',
                status: 'PENDING',
                match_order: null
            };
            showCreateSwissMatchModal.value = true;
        };

        const submitCreateSwissMatch = async () => {
            if (!selectedTournamentData.value) return;
            if (!swissMatchForm.value.team1_id || !swissMatchForm.value.team2_id) {
                alert("Harap pilih Tim 1 dan Tim 2 terlebih dahulu!");
                return;
            }
            try {
                const payload = {
                    ...swissMatchForm.value,
                    stage: 'SWISS'
                };
                const res = await fetch(`/api/tournaments/${selectedTournamentData.value.id}/matches`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await parseApiResponse(res);
                alert(data.message || "Pertandingan Swiss berhasil ditambahkan!");
                showCreateSwissMatchModal.value = false;
                await selectTournament(selectedTournamentData.value.id);
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const triggerProgressSwiss = async () => {
            if (!selectedTournamentData.value) return;
            try {
                const res = await fetch(`/api/tournaments/${selectedTournamentData.value.id}/progress-swiss`, {
                    method: 'POST'
                });
                const data = await parseApiResponse(res);
                alert(data.message);
                await selectTournament(selectedTournamentData.value.id);
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const forceSeedPlayoff = async () => {
            if (!selectedTournamentData.value) return;
            if (!confirm("Tempatkan 8 tim teratas Swiss Stage langsung ke bagan Playoff Upper Bracket?")) return;
            try {
                const res = await fetch(`/api/tournaments/${selectedTournamentData.value.id}/force-seed-playoff`, {
                    method: 'POST'
                });
                const data = await parseApiResponse(res);
                alert(data.message);
                await selectTournament(selectedTournamentData.value.id);
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const openTeamTrophyCabinet = async (team, seasonFilter = null) => {
            try {
                const teamId = team.id || team.team_id;
                const url = seasonFilter
                    ? `/api/trophies/history?team_id=${teamId}&season=${seasonFilter}`
                    : `/api/trophies/history?team_id=${teamId}`;
                const res = await fetch(url);
                const trophies = await res.json();
                const baseTeam = getTeamObject(teamId) || team;
                const displayPoints = seasonFilter
                    ? trophies.reduce((sum, t) => sum + (t.points || 0), 0)
                    : (baseTeam.points ?? team.total_points ?? 0);
                selectedTeamForCabinet.value = {
                    ...baseTeam,
                    points: displayPoints,
                    cabinetSeasonFilter: seasonFilter || null,
                    trophies_detail: trophies.map(t => ({
                        image: t.trophy_image,
                        title: t.trophy_title,
                        season: t.season,
                        placement: t.placement,
                        points: t.points,
                        tournament_name: t.tournament_name
                    }))
                };
            } catch (e) {
                console.error("Error fetching team trophies:", e);
            }
        };

        // Helper for safe API call response parsing
        const parseApiResponse = async (res) => {
            let data = null;
            try {
                data = await res.json();
            } catch (_) {
                const text = await res.text();
                throw new Error(text || `HTTP ${res.status}: Terjadi kesalahan pada server`);
            }
            if (!res.ok) {
                throw new Error(data.detail || data.message || `HTTP ${res.status}: Terjadi kesalahan`);
            }
            return data;
        };

        // Workflow Action Handlers
        const createMslTournament = async () => {
            try {
                const res = await fetch(`/api/season/${workflowData.value.season}/create-msl`, { method: 'POST' });
                const data = await parseApiResponse(res);
                alert(data.message);
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const createMTournament = async () => {
            try {
                const res = await fetch(`/api/season/${workflowData.value.season}/create-m-championship`, { method: 'POST' });
                const data = await parseApiResponse(res);
                alert(data.message);
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };

        const startNewSeason = async () => {
            if (!confirm(`Apakah Anda yakin ingin memulai Season ${workflowData.value.season + 1}? Seluruh turnamen MPL untuk season baru akan otomatis dibuat.`)) return;
            try {
                const res = await fetch('/api/season/start-new', { method: 'POST' });
                const data = await parseApiResponse(res);
                alert(data.message);
                selectedSeasonWorkflow.value = data.new_season || (workflowData.value.season + 1);
                await refreshAll();
            } catch (e) {
                alert("Error: " + e.message);
            }
        };



        const saveSettings = async () => {
            try {
                const res = await fetch('/api/settings', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(settingsForm.value)
                });
                const data = await res.json();
                openSettingsModal.value = false;
                await refreshAll();
                alert(data.message);
            } catch (e) {
                alert("Error saving settings: " + e);
            }
        };

        // Computed properties
        const filteredTeams = computed(() => {
            const source = selectedTeamSeasonFilter.value ? seasonalTeams.value : teams.value;
            if (!selectedRegionFilter.value) return source;
            return source.filter(t => t.region_id === selectedRegionFilter.value);
        });

        const displayedRegions = computed(() => {
            return selectedRegionSeasonFilter.value ? seasonalRegions.value : regions.value;
        });

        const filteredTournaments = computed(() => {
            let list = tournaments.value;
            if (tournamentSeasonFilter.value) {
                list = list.filter(t => t.season === parseInt(tournamentSeasonFilter.value));
            }
            if (tournamentCategoryTab.value === 'NATIONAL') {
                list = list.filter(t => t.type === 'MPL');
                if (nationalRegionTab.value && nationalRegionTab.value !== 'ALL') {
                    list = list.filter(t => t.region_id === nationalRegionTab.value);
                }
                return list;
            }
            list = list.filter(t => t.type === 'MSL' || t.type === 'M_SERIES');
            if (internationalTypeTab.value && internationalTypeTab.value !== 'ALL') {
                list = list.filter(t => t.type === internationalTypeTab.value);
            }
            return list;
        });

        const nationalRegionsOrder = ['ID', 'PH', 'MY', 'SEA', 'PEL', 'MEA', 'AM'];

        const filteredTrophiesHistory = computed(() => {
            if (!selectedTrophySeasonFilter.value) return trophiesHistory.value;
            return trophiesHistory.value.filter(th => th.season === parseInt(selectedTrophySeasonFilter.value));
        });

        const confirmedM4Count = computed(() => {
            if (!roadData.value.m_championship?.slots) return 0;
            return roadData.value.m_championship.slots.filter(s => s.status === 'CONFIRMED').length;
        });

        const confirmedMslCount = computed(() => {
            if (!roadData.value.msl_championship?.slots) return 0;
            return roadData.value.msl_championship.slots.filter(s => s.status === 'CONFIRMED').length;
        });

        // Bracket & Swiss Stage Computed Properties
        const tournamentPlayoffMatches = computed(() => {
            if (!selectedTournamentData.value?.matches) return [];
            return selectedTournamentData.value.matches.filter(m => m.stage === 'PLAYOFF' || !m.stage);
        });

        const tournamentSwissMatches = computed(() => {
            if (!selectedTournamentData.value?.matches) return [];
            return selectedTournamentData.value.matches.filter(m => m.stage === 'SWISS');
        });

        const hasSwissStage = computed(() => {
            return tournamentSwissMatches.value.length > 0;
        });

        const currentStageMatches = computed(() => {
            if (tournamentModalStage.value === 'SWISS') {
                return tournamentSwissMatches.value;
            }
            const all = [...playoffQualifierMatches.value, ...tournamentPlayoffMatches.value];
            return all.sort((a, b) => (a.match_order || a.id || 0) - (b.match_order || b.id || 0));
        });

        const playoffUpperRounds = computed(() => {
            const isMpl = selectedTournamentData.value?.type === 'MPL';
            const matches = tournamentPlayoffMatches.value.filter(m => m.bracket_type === 'UPPER');
            const r1 = matches.filter(m => ['Match 1', 'Match 2', 'Match 3', 'Match 4'].includes(m.round_name));
            const r2 = matches.filter(m => ['Match 5', 'Match 6'].includes(m.round_name));
            const r3 = matches.filter(m => ['Upper Final', 'Up Final', 'Final Upper'].includes(m.round_name));
            
            const rounds = [];
            if (r1.length) rounds.push({ name: isMpl ? 'Upper Semifinals' : 'Upper Quarterfinals', matches: r1 });
            if (r2.length) rounds.push({ name: 'Upper Semifinals', matches: r2 });
            if (r3.length) rounds.push({ name: isMpl ? 'Final Upper' : 'Upper Final', matches: r3 });
            return rounds;
        });

        const playoffLowerRounds = computed(() => {
            const isMpl = selectedTournamentData.value?.type === 'MPL';
            const matches = tournamentPlayoffMatches.value.filter(m => m.bracket_type === 'LOWER');
            const r1 = matches.filter(m => ['Match 7', 'Match 8'].includes(m.round_name));
            const r2 = matches.filter(m => ['Match 9', 'Match 10'].includes(m.round_name));
            const r3 = matches.filter(m => ['Lower Semifinal', 'Low SF', 'Match 4'].includes(m.round_name));
            const r4 = matches.filter(m => ['Lower Final', 'Low Final', 'Final Lower'].includes(m.round_name));
            
            const rounds = [];
            if (r1.length) rounds.push({ name: 'Lower Round 1', matches: r1 });
            if (r2.length) rounds.push({ name: 'Lower Quarterfinals', matches: r2 });
            if (r3.length) rounds.push({ name: isMpl ? 'Lower Semifinal' : 'Lower Semifinals', matches: r3 });
            if (r4.length) rounds.push({ name: isMpl ? 'Final Lower' : 'Lower Final', matches: r4 });
            return rounds;
        });

        const playoffQualifierMatches = computed(() => {
            if (!selectedTournamentData.value?.matches) return [];
            return selectedTournamentData.value.matches.filter(m => m.bracket_type === 'QUALIFIER');
        });

        const playoffGrandFinal = computed(() => {
            return tournamentPlayoffMatches.value.find(m => m.bracket_type === 'FINAL' || m.round_name === 'Grand Final') || null;
        });

        const swissRounds = computed(() => {
            const matches = tournamentSwissMatches.value;
            if (!matches.length) return [];
            
            const roundDefs = [
                {
                    roundTitle: 'Ronde 1',
                    poolName: 'Pool 0-0 (16 Tim)',
                    badge: '8 Match BO1',
                    badgeClass: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
                    pools: [
                        {
                            name: 'Pool 0-0',
                            type: 'neutral',
                            icon: '🎱',
                            title: 'Pool 0-0 (Semua Tim)',
                            subtitle: '8 Pertandingan BO1',
                            badge: 'BO1',
                            badgeClass: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
                            borderClass: 'border-slate-800 hover:border-blue-500/40 bg-slate-900/90',
                            matches: matches.filter(m => m.round_name === 'Round 1')
                        }
                    ]
                },
                {
                    roundTitle: 'Ronde 2',
                    poolName: 'Pool 1-0 & Pool 0-1',
                    badge: '8 Match BO1',
                    badgeClass: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
                    pools: [
                        {
                            name: 'Pool 1-0 (High)',
                            type: 'high',
                            icon: '🔥',
                            title: 'Pool 1-0 (Pemenang R1)',
                            subtitle: '4 Match • Menuju Rekor 2-0',
                            badge: 'High Pool (1-0)',
                            badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
                            borderClass: 'border-emerald-500/30 hover:border-emerald-400/60 bg-emerald-950/15',
                            matches: matches.filter(m => m.round_name.includes('Round 2') && (m.bracket_type.includes('1-0') || m.round_name.includes('High')))
                        },
                        {
                            name: 'Pool 0-1 (Low)',
                            type: 'low',
                            icon: '⚠️',
                            title: 'Pool 0-1 (Kalah R1)',
                            subtitle: '4 Match • Menghindari Rekor 0-2',
                            badge: 'Low Pool (0-1)',
                            badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
                            borderClass: 'border-amber-500/30 hover:border-amber-400/60 bg-amber-950/15',
                            matches: matches.filter(m => m.round_name.includes('Round 2') && (m.bracket_type.includes('0-1') || m.round_name.includes('Low')))
                        }
                    ]
                },
                {
                    roundTitle: 'Ronde 3',
                    poolName: 'Pool 2-0, 1-1, 0-2',
                    badge: '8 Match (BO3 & BO1)',
                    badgeClass: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
                    pools: [
                        {
                            name: 'Pool 2-0 (High)',
                            type: 'qualification',
                            icon: '⭐',
                            title: 'Pool 2-0 (Tiket Playoff)',
                            subtitle: '2 Match BO3 • Menang Lolos ke Playoff!',
                            badge: 'Tiket Playoff',
                            badgeClass: 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50 font-bold',
                            borderClass: 'border-emerald-500/50 hover:border-emerald-400 bg-emerald-950/25 shadow-emerald-500/5 shadow-md',
                            matches: matches.filter(m => m.round_name.includes('Round 3') && (m.bracket_type.includes('2-0') || m.round_name.includes('High')))
                        },
                        {
                            name: 'Pool 1-1 (Mid)',
                            type: 'mid',
                            icon: '⚔️',
                            title: 'Pool 1-1 (Pertengahan)',
                            subtitle: '4 Match BO1 • Menuju Rekor 2-1 / 1-2',
                            badge: 'Mid Pool',
                            badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
                            borderClass: 'border-slate-800 hover:border-indigo-500/40 bg-slate-900/80',
                            matches: matches.filter(m => m.round_name.includes('Round 3') && (m.bracket_type.includes('1-1') || m.round_name.includes('Mid')))
                        },
                        {
                            name: 'Pool 0-2 (Low)',
                            type: 'elimination',
                            icon: '💀',
                            title: 'Pool 0-2 (Zona Gugur)',
                            subtitle: '2 Match BO3 • Kalah Tereliminasi!',
                            badge: 'Zona Gugur',
                            badgeClass: 'bg-rose-500/25 text-rose-300 border-rose-500/50 font-bold',
                            borderClass: 'border-rose-500/50 hover:border-rose-400 bg-rose-950/25 shadow-rose-500/5 shadow-md',
                            matches: matches.filter(m => m.round_name.includes('Round 3') && (m.bracket_type.includes('0-2') || m.round_name.includes('Low')))
                        }
                    ]
                },
                {
                    roundTitle: 'Ronde 4',
                    poolName: 'Pool 2-1 & Pool 1-2',
                    badge: '6 Match BO3',
                    badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
                    pools: [
                        {
                            name: 'Pool 2-1 (High)',
                            type: 'qualification',
                            icon: '⭐',
                            title: 'Pool 2-1 (Tiket Playoff)',
                            subtitle: '3 Match BO3 • Menang Lolos ke Playoff!',
                            badge: 'Tiket Playoff',
                            badgeClass: 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50 font-bold',
                            borderClass: 'border-emerald-500/50 hover:border-emerald-400 bg-emerald-950/25 shadow-emerald-500/5 shadow-md',
                            matches: matches.filter(m => m.round_name.includes('Round 4') && (m.bracket_type.includes('2-1') || m.round_name.includes('High')))
                        },
                        {
                            name: 'Pool 1-2 (Low)',
                            type: 'elimination',
                            icon: '💀',
                            title: 'Pool 1-2 (Zona Gugur)',
                            subtitle: '3 Match BO3 • Kalah Tereliminasi!',
                            badge: 'Zona Gugur',
                            badgeClass: 'bg-rose-500/25 text-rose-300 border-rose-500/50 font-bold',
                            borderClass: 'border-rose-500/50 hover:border-rose-400 bg-rose-950/25 shadow-rose-500/5 shadow-md',
                            matches: matches.filter(m => m.round_name.includes('Round 4') && (m.bracket_type.includes('1-2') || m.round_name.includes('Low')))
                        }
                    ]
                },
                {
                    roundTitle: 'Ronde 5 (Decider)',
                    poolName: 'Pool 2-2',
                    badge: '3 Match BO3 Decider',
                    badgeClass: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
                    pools: [
                        {
                            name: 'Pool 2-2 (Decider)',
                            type: 'decider',
                            icon: '⚡',
                            title: 'Pool 2-2 (Laga Penentuan)',
                            subtitle: '3 Match BO3 • Menang Lolos, Kalah Gugur!',
                            badge: 'Do or Die',
                            badgeClass: 'bg-amber-500/25 text-amber-300 border-amber-500/50 font-bold',
                            borderClass: 'border-amber-500/50 hover:border-amber-400 bg-amber-950/25 shadow-amber-500/5 shadow-md',
                            matches: matches.filter(m => m.round_name.includes('Round 5'))
                        }
                    ]
                }
            ];

            return roundDefs.map(r => ({
                ...r,
                matches: r.pools.flatMap(p => p.matches)
            }));
        });

        const swissQualifiedTeams = computed(() => {
            const matches = tournamentSwissMatches.value;
            if (!matches.length) return [];
            const qWinners = [];
            const r3High = matches.filter(m => m.bracket_type.includes('2-0'));
            const r4High = matches.filter(m => m.bracket_type.includes('2-1'));
            const r5 = matches.filter(m => m.bracket_type.includes('2-2'));
            
            [...r3High, ...r4High, ...r5].forEach(m => {
                if (m.winner_id) {
                    const tName = m.winner_id === m.team1_id ? m.team1_name : m.team2_name;
                    const tLogo = m.winner_id === m.team1_id ? m.team1_logo : m.team2_logo;
                    qWinners.push({ id: m.winner_id, name: tName || m.winner_id, logo: tLogo });
                }
            });
            return qWinners;
        });

        const swissEliminatedTeams = computed(() => {
            const matches = tournamentSwissMatches.value;
            if (!matches.length) return [];
            const elim = [];
            const r3Low = matches.filter(m => m.bracket_type.includes('0-2'));
            const r4Low = matches.filter(m => m.bracket_type.includes('1-2'));
            const r5 = matches.filter(m => m.bracket_type.includes('2-2'));
            
            [...r3Low, ...r4Low, ...r5].forEach(m => {
                const lId = m.loser_id || (m.winner_id ? (m.winner_id === m.team1_id ? m.team2_id : m.team1_id) : null);
                if (lId) {
                    const tName = lId === m.team1_id ? m.team1_name : m.team2_name;
                    const tLogo = lId === m.team1_id ? m.team1_logo : m.team2_logo;
                    elim.push({ id: lId, name: tName || lId, logo: tLogo });
                }
            });
            return elim;
        });

        onMounted(() => {
            refreshAll();
        });

        return {
            currentTab,
            tabs,
            mobileMenuOpen,
            openSettingsModal,
            stats,
            teams,
            regions,
            tournaments,
            roadData,
            selectedTournamentData,
            selectedRegionFilter,
            selectedTeamSeasonFilter,
            fetchSeasonalTeams,
            setTeamSeasonFilter,
            selectedRegionSeasonFilter,
            fetchSeasonalRegions,
            setRegionSeasonFilter,
            displayedRegions,
            tournamentCategoryTab,
            nationalRegionTab,
            internationalTypeTab,
            tournamentSeasonFilter,
            nationalRegionsOrder,
            settingsForm,
            availableSeasons,
            filteredTeams,
            filteredTournaments,
            confirmedM4Count,
            confirmedMslCount,
            trophiesHistory,
            selectedTrophySeasonFilter,
            filteredTrophiesHistory,
            selectedSeasonWorkflow,
            workflowData,
            selectedTeamForCabinet,
            tournamentModalView,
            tournamentModalStage,
            tournamentPlayoffMatches,
            tournamentSwissMatches,
            hasSwissStage,
            currentStageMatches,
            playoffUpperRounds,
            playoffLowerRounds,
            playoffQualifierMatches,
            playoffGrandFinal,
            swissRounds,
            swissQualifiedTeams,
            swissEliminatedTeams,
            editingMatch,
            matchEditForm,
            openEditMatchModal,
            onScoreInputAutoWinner,
            onTeamSelectChange,
            getRegionalTeamsForCurrentTournament,
            getTeamObject,
            getTeamDisplayName,
            getTeamCountryCode,
            getTeamFlagUrl,
            getTeamCountryName,
            generateQualifiers,
            saveMatchScore,
            deleteMatch,
            showCreateSwissMatchModal,
            swissMatchForm,
            openCreateSwissMatchModal,
            submitCreateSwissMatch,
            triggerProgressSwiss,
            forceSeedPlayoff,
            finishForm,
            showPodiumEdit,
            getAvailableTeamsForTournament,
            submitFinishTournament,
            selectTournament,
            openTeamTrophyCabinet,
            createMslTournament,
            createMTournament,
            startNewSeason,
            fetchWorkflowStatus,
            saveSettings,
            refreshAll
        };
    }
}).mount('#app');
