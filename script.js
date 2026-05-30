(() => {
	const studentDirectory = document.getElementById("student-directory");
	const unionCountCard = document.getElementById("union-count");
	const intersectionCountCard = document.getElementById("intersection-count");
	const activeClubsCountCard = document.getElementById("active-clubs-count");
	const resultsDashboard = document.getElementById("results-dashboard");

	const clubNodes = {
		A: document.querySelector('#club-a .dropzone-list'),
		B: document.querySelector('#club-b .dropzone-list'),
		C: document.querySelector('#club-c .dropzone-list'),
	};

	const clubLabels = {
		A: "Coding Society",
		B: "Sports Club",
		C: "Debating Team",
	};

	const codingSociety = [];
	const sportsClub = [];
	const debatingTeam = [];

	window.codingSociety = codingSociety;
	window.sportsClub = sportsClub;
	window.debatingTeam = debatingTeam;

	const clubStateMap = {
		A: codingSociety,
		B: sportsClub,
		C: debatingTeam,
	};

	let previousSuperAchievers = new Set();

	const collator = new Intl.Collator(undefined, { sensitivity: "base" });

	function createStudentItem(name) {
		const item = document.createElement("li");
		item.className = "student-item";
		item.textContent = name;
		item.setAttribute("draggable", "true");
		return item;
	}

	function getStudentName(element) {
		return element?.textContent?.trim() ?? "";
	}

	function getNamesFromList(listElement) {
		return Array.from(listElement.querySelectorAll(".student-item")).map(getStudentName).filter(Boolean);
	}

	function syncArraysFromDom() {
		for (const key of Object.keys(clubNodes)) {
			const members = getNamesFromList(clubNodes[key]);
			const target = clubStateMap[key];
			target.splice(0, target.length, ...members);
		}
	}

	function buildMembershipMap() {
		const membershipMap = new Map();

		for (const [key, members] of Object.entries(clubStateMap)) {
			for (const name of members) {
				if (!membershipMap.has(name)) {
					membershipMap.set(name, new Set());
				}
				membershipMap.get(name).add(key);
			}
		}

		return membershipMap;
	}

	function sortNames(names) {
		return [...new Set(names)].sort(collator.compare);
	}

	function computeSetTheory() {
		const membershipMap = buildMembershipMap();
		const union = [];
		const superAchievers = [];
		const exclusiveMembers = [];
		const pairwiseIntersections = {
			"A and B only": [],
			"A and C only": [],
			"B and C only": [],
		};

		for (const [name, membershipSet] of membershipMap.entries()) {
			union.push(name);

			if (membershipSet.size === 3) {
				superAchievers.push(name);
			} else if (membershipSet.size === 1) {
				exclusiveMembers.push(name);
			} else if (membershipSet.size === 2) {
				const hasA = membershipSet.has("A");
				const hasB = membershipSet.has("B");
				const hasC = membershipSet.has("C");

				if (hasA && hasB) {
					pairwiseIntersections["A and B only"].push(name);
				} else if (hasA && hasC) {
					pairwiseIntersections["A and C only"].push(name);
				} else if (hasB && hasC) {
					pairwiseIntersections["B and C only"].push(name);
				}
			}
		}

		return {
			union: sortNames(union),
			superAchievers: sortNames(superAchievers),
			exclusiveMembers: sortNames(exclusiveMembers),
			pairwiseIntersections: Object.fromEntries(
				Object.entries(pairwiseIntersections).map(([label, names]) => [label, sortNames(names)])
			),
			activeClubs: Object.values(clubStateMap).filter((members) => members.length > 0).length,
		};
	}

	function renderList(items, emptyMessage) {
		if (!items.length) {
			return `<li>${emptyMessage}</li>`;
		}

		return items.map((item) => `<li>${item}</li>`).join("");
	}

	function renderResultsDashboard(stats) {
        const pairwiseCards = Object.entries(stats.pairwiseIntersections)
            .map(
                ([label, members]) => `
                    <section>
                        <h3>${label}</h3>
                        <p>${members.length} student${members.length === 1 ? "" : "s"}</p>
                        <ul style="padding-left: 20px;">${renderList(members, "None")}</ul>
                    </section>
                `
            )
            .join("");

        resultsDashboard.innerHTML = `
            <div class="results-layout" style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));">
                <section>
                    <h3>Exclusive Members</h3>
                    <p>${stats.exclusiveMembers.length} student${stats.exclusiveMembers.length === 1 ? "" : "s"} in only one set</p>
                    <ul style="padding-left: 20px;">${renderList(stats.exclusiveMembers, "No exclusive members yet")}</ul>
                </section>

                <section>
                    <h3>Super Achievers (All 3)</h3>
                    <p>${stats.superAchievers.length} student${stats.superAchievers.length === 1 ? "" : "s"} in all 3 sets</p>
                    <ul style="padding-left: 20px;">${renderList(stats.superAchievers, "No super achievers yet")}</ul>
                </section>

                <section style="grid-column:1/-1;">
                    <h3>Pairwise Intersections</h3>
                    <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));">
                        ${pairwiseCards}
                    </div>
                </section>
            </div>
        `;
    }

	function updateAnalyticsCards(stats) {
		unionCountCard.textContent = stats.union.length;
		intersectionCountCard.textContent = stats.superAchievers.length;
		if (activeClubsCountCard) {
			activeClubsCountCard.textContent = stats.activeClubs;
		}
	}

	function triggerConfetti() {
		if (typeof window.confetti !== "function") {
			return;
		}

		window.confetti({
			particleCount: 120,
			spread: 70,
			origin: { y: 0.72 },
			colors: ["#183b66", "#24538b", "#5f8dd3", "#ffffff"],
		});
	}

	function showToast(message, icon = "success") {
		if (typeof window.Swal === "undefined") {
			return;
		}

		window.Swal.fire({
			toast: true,
			position: "top-end",
			icon,
			title: message,
			showConfirmButton: false,
			timer: 1500,
			timerProgressBar: true,
			background: "#ffffff",
			color: "#102033",
		});
	}

	function refreshDashboard({ animateSuperAchievers = true } = {}) {
		syncArraysFromDom();

		const stats = computeSetTheory();
		updateAnalyticsCards(stats);
		renderResultsDashboard(stats);

		if (animateSuperAchievers) {
			const currentSuperAchievers = new Set(stats.superAchievers);
			const newlyAchieved = [...currentSuperAchievers].filter((name) => !previousSuperAchievers.has(name));

			if (newlyAchieved.length > 0) {
				triggerConfetti();
			}

			previousSuperAchievers = currentSuperAchievers;
		} else {
			previousSuperAchievers = new Set(stats.superAchievers);
		}
	}

	function restoreItemToSource(sourceList, name, oldIndex) {
		if (!sourceList || sourceList.id === "student-directory") {
			return;
		}

		const restoredItem = createStudentItem(name);
		const referenceNode = sourceList.children[oldIndex] ?? null;
		sourceList.insertBefore(restoredItem, referenceNode);
	}

	function removeDuplicateIfNeeded(event) {
		if (event.to.id === "student-directory") {
			return false;
		}

		const targetList = event.to;
		const movedName = getStudentName(event.item);
		const matches = getNamesFromList(targetList).filter((name) => name === movedName);

		if (matches.length <= 1) {
			return false;
		}

		if (event.from.id !== "student-directory") {
			restoreItemToSource(event.from, movedName, event.oldIndex ?? event.from.children.length);
		}

		event.item.remove();
		showToast(`${movedName} is already in ${targetList.closest(".dropzone-card")?.querySelector("h3")?.textContent ?? "that club"}.`, "warning");
		return true;
	}

	function handleClubAdd(event) {
		const movedName = getStudentName(event.item);
		const clubLabel = event.to.closest(".dropzone-card")?.querySelector("h3")?.textContent ?? "Club";

		if (event.to.id === "student-directory") {
			event.item.remove();
			showToast(`${movedName} removed from clubs.`, "info");
			refreshDashboard();
			return;
		}

		if (removeDuplicateIfNeeded(event)) {
			refreshDashboard({ animateSuperAchievers: false });
			return;
		}

		showToast(`${movedName} moved to ${clubLabel}.`);
		refreshDashboard();
	}

	function initializeSortable(listElement, isDirectory = false) {
        if (!listElement || typeof Sortable === "undefined") {
            return;
        }

        // This is the missing logic! If it's the directory, make it an infinite clone pool.
        const groupLogic = isDirectory ? { name: "shared", pull: "clone", put: false } : "shared";

        Sortable.create(listElement, {
            group: groupLogic,
            sort: !isDirectory, // Prevents you from accidentally shuffling the directory names
            animation: 150,
            ghostClass: "sortable-ghost",
            chosenClass: "sortable-chosen",
            dragClass: "sortable-drag",
            forceFallback: true,
            fallbackOnBody: true,
            swapThreshold: 0.65,
            onAdd: isDirectory ? undefined : handleClubAdd, 
            onEnd() {
                refreshDashboard({ animateSuperAchievers: false });
            },
        });
    }

	initializeSortable(studentDirectory, true);
	Object.values(clubNodes).forEach((listElement) => initializeSortable(listElement, false));

	refreshDashboard({ animateSuperAchievers: false });
})();
