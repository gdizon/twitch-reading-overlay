import test from "node:test";
import assert from "node:assert/strict";

import {
    DEFAULT_ROTATION_INTERVAL,
    normalizeRotationInterval,
    getReaderIds,
    createCarouselState,
    reconcileReaderOrder,
    getNextReaderId,
    getReplacementReaderId,
    reconcileCarouselState,
    advanceCarouselState
} from "../src/app/lib/carouselState.js";

const readerA = Object.freeze({
    id: "101",
    username: "cozyreader",
    bookTitle: "The Night Circus",
    progressType: "page",
    currentPage: 128,
    totalPages: 387
});

const readerB = Object.freeze({
    id: "102",
    username: "bookishbee",
    bookTitle: "Fourth Wing",
    progressType: "page",
    currentPage: 245,
    totalPages: 498
});

const readerC = Object.freeze({
    id: "103",
    username: "moonlightreads",
    bookTitle: "The Cruel Prince",
    progressType: "chapter",
    currentChapter: 12,
    totalChapters: 30
});

const readerD = Object.freeze({
    id: "104",
    username: "readingfox",
    bookTitle: "The Hobbit"
});

const readerE = Object.freeze({
    id: "105",
    username: "quietreader"
});

const readerF = Object.freeze({
    id: "106",
    username: "nightreader"
});


// ========================================
// Rotation interval normalization
// ========================================

test("normalizeRotationInterval: uses default interval", () => {
    assert.equal(
        normalizeRotationInterval(),
        DEFAULT_ROTATION_INTERVAL
    );
});

test("normalizeRotationInterval: accepts 5000ms", () => {
    assert.equal(normalizeRotationInterval(5000), 5000);
});

test("normalizeRotationInterval: accepts custom interval", () => {
    assert.equal(normalizeRotationInterval(10000), 10000);
});

test("normalizeRotationInterval: floors decimal values", () => {
    assert.equal(normalizeRotationInterval(2500.8), 2500);
});

test("normalizeRotationInterval: minimum positive delay is 1ms", () => {
    assert.equal(normalizeRotationInterval(0.5), 1);
});

test("normalizeRotationInterval: rejects zero", () => {
    assert.equal(normalizeRotationInterval(0), 5000);
});

test("normalizeRotationInterval: rejects negative values", () => {
    assert.equal(normalizeRotationInterval(-1000), 5000);
});

test("normalizeRotationInterval: rejects NaN", () => {
    assert.equal(normalizeRotationInterval(NaN), 5000);
});

test("normalizeRotationInterval: rejects Infinity", () => {
    assert.equal(normalizeRotationInterval(Infinity), 5000);
});

test("normalizeRotationInterval: rejects numeric strings", () => {
    assert.equal(normalizeRotationInterval("3000"), 5000);
});

test("normalizeRotationInterval: rejects null", () => {
    assert.equal(normalizeRotationInterval(null), 5000);
});

test("normalizeRotationInterval: handles undefined", () => {
    assert.equal(normalizeRotationInterval(undefined), 5000);
});

test("normalizeRotationInterval: accepts maximum timer value", () => {
    assert.equal(
        normalizeRotationInterval(2147483647),
        2147483647
    );
});

test("normalizeRotationInterval: rejects timer overflow", () => {
    assert.equal(
        normalizeRotationInterval(2147483648),
        5000
    );
});


// ========================================
// Reader ID extraction
// ========================================

test("getReaderIds: handles empty reader array", () => {
    assert.deepEqual(getReaderIds([]), []);
});

test("getReaderIds: handles a single reader", () => {
    assert.deepEqual(
        getReaderIds([readerA]),
        ["101"]
    );
});

test("getReaderIds: preserves incoming order", () => {
    assert.deepEqual(
        getReaderIds([readerC, readerA, readerB]),
        ["103", "101", "102"]
    );
});

test("getReaderIds: removes duplicate reader IDs", () => {
    assert.deepEqual(
        getReaderIds([
            readerA,
            readerB,
            readerA,
            readerC,
            readerB
        ]),
        ["101", "102", "103"]
    );
});


// ========================================
// Carousel initialization
// ========================================

test("createCarouselState: initializes empty state", () => {
    assert.deepEqual(
        createCarouselState([]),
        {
            readerOrder: [],
            currentReaderId: null
        }
    );
});

test("createCarouselState: initializes a single reader", () => {
    assert.deepEqual(
        createCarouselState([readerA]),
        {
            readerOrder: ["101"],
            currentReaderId: "101"
        }
    );
});

test("createCarouselState: selects first available reader", () => {
    assert.deepEqual(
        createCarouselState([
            readerB,
            readerC,
            readerA
        ]),
        {
            readerOrder: ["102", "103", "101"],
            currentReaderId: "102"
        }
    );
});

test("createCarouselState: excludes duplicate IDs", () => {
    assert.deepEqual(
        createCarouselState([
            readerA,
            readerB,
            readerA
        ]),
        {
            readerOrder: ["101", "102"],
            currentReaderId: "101"
        }
    );
});


// ========================================
// Reader order reconciliation
// ========================================

test("reconcileReaderOrder: handles empty arrays", () => {
    assert.deepEqual(
        reconcileReaderOrder([], []),
        []
    );
});

test("reconcileReaderOrder: initializes new readers", () => {
    assert.deepEqual(
        reconcileReaderOrder(
            [],
            ["101", "102"]
        ),
        ["101", "102"]
    );
});

test("reconcileReaderOrder: preserves existing order", () => {
    assert.deepEqual(
        reconcileReaderOrder(
            ["101", "102", "103"],
            ["103", "101", "102"]
        ),
        ["101", "102", "103"]
    );
});

test("reconcileReaderOrder: appends new readers", () => {
    assert.deepEqual(
        reconcileReaderOrder(
            ["101", "102"],
            ["104", "102", "103", "101"]
        ),
        ["101", "102", "104", "103"]
    );
});

test("reconcileReaderOrder: removes inactive readers", () => {
    assert.deepEqual(
        reconcileReaderOrder(
            ["101", "102", "103"],
            ["101", "103"]
        ),
        ["101", "103"]
    );
});

test("reconcileReaderOrder: handles additions and removals together", () => {
    assert.deepEqual(
        reconcileReaderOrder(
            ["101", "102", "103"],
            ["104", "103", "101"]
        ),
        ["101", "103", "104"]
    );
});

test("reconcileReaderOrder: does not mutate input arrays", () => {
    const previousOrder = Object.freeze([
        "101", "102", "103"
    ]);

    const incomingIds = Object.freeze([
        "103", "101", "104"
    ]);

    const result = reconcileReaderOrder(
        previousOrder,
        incomingIds
    );

    assert.deepEqual(
        result,
        ["101", "103", "104"]
    );

    assert.deepEqual(
        previousOrder,
        ["101", "102", "103"]
    );

    assert.deepEqual(
        incomingIds,
        ["103", "101", "104"]
    );
});


// ========================================
// Next-reader selection
// ========================================

test("getNextReaderId: returns null for empty rotation", () => {
    assert.equal(
        getNextReaderId([], null),
        null
    );
});

test("getNextReaderId: returns same ID for single reader", () => {
    assert.equal(
        getNextReaderId(["101"], "101"),
        "101"
    );
});

test("getNextReaderId: selects next reader", () => {
    assert.equal(
        getNextReaderId(
            ["101", "102", "103"],
            "101"
        ),
        "102"
    );
});

test("getNextReaderId: wraps around to first reader", () => {
    assert.equal(
        getNextReaderId(
            ["101", "102", "103"],
            "103"
        ),
        "101"
    );
});

test("getNextReaderId: handles unknown current reader", () => {
    assert.equal(
        getNextReaderId(
            ["101", "102", "103"],
            "999"
        ),
        "101"
    );
});


// ========================================
// Replacement-reader selection
// ========================================

test("getReplacementReaderId: returns null when no readers remain", () => {
    assert.equal(
        getReplacementReaderId(
            ["101", "102"],
            [],
            "101"
        ),
        null
    );
});

test("getReplacementReaderId: selects next surviving reader", () => {
    assert.equal(
        getReplacementReaderId(
            ["101", "102", "103"],
            ["101", "103"],
            "102"
        ),
        "103"
    );
});

test("getReplacementReaderId: skips multiple removed readers", () => {
    assert.equal(
        getReplacementReaderId(
            ["101", "102", "103", "104"],
            ["101", "104"],
            "102"
        ),
        "104"
    );
});

test("getReplacementReaderId: wraps around previous rotation", () => {
    assert.equal(
        getReplacementReaderId(
            ["101", "102", "103"],
            ["101", "102"],
            "103"
        ),
        "101"
    );
});

test("getReplacementReaderId: prioritizes surviving readers over new readers", () => {
    assert.equal(
        getReplacementReaderId(
            ["101", "102", "103"],
            ["104", "101"],
            "102"
        ),
        "101"
    );
});

test("getReplacementReaderId: selects first new reader when none survive", () => {
    assert.equal(
        getReplacementReaderId(
            ["101", "102", "103"],
            ["105", "106"],
            "102"
        ),
        "105"
    );
});

test("getReplacementReaderId: handles unknown removed reader", () => {
    assert.equal(
        getReplacementReaderId(
            ["101", "102"],
            ["103", "104"],
            "999"
        ),
        "103"
    );
});


// ========================================
// Carousel state reconciliation
// ========================================

test("reconcileCarouselState: preserves unchanged empty state", () => {
    const state = createCarouselState([]);

    const result = reconcileCarouselState(
        state,
        []
    );

    assert.equal(result, state);
});

test("reconcileCarouselState: initializes after empty state", () => {
    const state = createCarouselState([]);

    const result = reconcileCarouselState(
        state,
        [readerA, readerB]
    );

    assert.deepEqual(result, {
        readerOrder: ["101", "102"],
        currentReaderId: "101"
    });
});

test("reconcileCarouselState: clears state when all readers leave", () => {
    const state = createCarouselState([
        readerA,
        readerB
    ]);

    const result = reconcileCarouselState(
        state,
        []
    );

    assert.deepEqual(result, {
        readerOrder: [],
        currentReaderId: null
    });
});

test("reconcileCarouselState: preserves state during progress updates", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB,
            readerC
        ])
    );

    const updatedReaders = [
        readerA,
        {
            ...readerB,
            currentPage: 300
        },
        readerC
    ];

    const result = reconcileCarouselState(
        state,
        updatedReaders
    );

    assert.equal(result, state);
    assert.equal(result.currentReaderId, "102");
});

test("reconcileCarouselState: preserves state during active book replacement", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB,
            readerC
        ])
    );

    const updatedReaders = [
        readerA,
        {
            ...readerB,
            bookTitle: "Iron Flame",
            currentPage: null,
            totalPages: null
        },
        readerC
    ];

    const result = reconcileCarouselState(
        state,
        updatedReaders
    );

    assert.equal(result, state);
    assert.equal(result.currentReaderId, "102");
});

test("reconcileCarouselState: appends new readers without changing selection", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB
        ])
    );

    const result = reconcileCarouselState(
        state,
        [readerC, readerB, readerA]
    );

    assert.deepEqual(result, {
        readerOrder: ["101", "102", "103"],
        currentReaderId: "102"
    });

    assert.notEqual(result, state);
});

test("reconcileCarouselState: preserves state when incoming array is reordered", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB,
            readerC
        ])
    );

    const result = reconcileCarouselState(
        state,
        [readerC, readerA, readerB]
    );

    assert.equal(result, state);
});

test("reconcileCarouselState: preserves selection when another reader leaves", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB,
            readerC
        ])
    );

    const result = reconcileCarouselState(
        state,
        [readerB, readerC]
    );

    assert.deepEqual(result, {
        readerOrder: ["102", "103"],
        currentReaderId: "102"
    });
});

test("reconcileCarouselState: replaces removed current reader", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB,
            readerC
        ])
    );

    const result = reconcileCarouselState(
        state,
        [readerA, readerC]
    );

    assert.deepEqual(result, {
        readerOrder: ["101", "103"],
        currentReaderId: "103"
    });
});

test("reconcileCarouselState: skips multiple removed readers", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB,
            readerC,
            readerD
        ])
    );

    const result = reconcileCarouselState(
        state,
        [readerA, readerD]
    );

    assert.deepEqual(result, {
        readerOrder: ["101", "104"],
        currentReaderId: "104"
    });
});

test("reconcileCarouselState: appends a reader who rejoins", () => {
    let state = createCarouselState([
        readerA,
        readerB,
        readerC
    ]);

    state = advanceCarouselState(state);

    state = reconcileCarouselState(
        state,
        [readerA, readerC]
    );

    const result = reconcileCarouselState(
        state,
        [
            readerA,
            {
                ...readerB,
                bookTitle: "Iron Flame"
            },
            readerC
        ]
    );

    assert.deepEqual(result, {
        readerOrder: ["101", "103", "102"],
        currentReaderId: "103"
    });
});

test("reconcileCarouselState: handles complete reader replacement", () => {
    const state = advanceCarouselState(
        createCarouselState([
            readerA,
            readerB,
            readerC
        ])
    );

    const result = reconcileCarouselState(
        state,
        [readerE, readerF]
    );

    assert.deepEqual(result, {
        readerOrder: ["105", "106"],
        currentReaderId: "105"
    });
});

test("reconcileCarouselState: maintains valid state during rapid changes", () => {
    let state = createCarouselState([
        readerA,
        readerB,
        readerC
    ]);

    const updates = [
        {
            readers: [
                readerA, readerB, readerC, readerD
            ],
            expectedOrder: ["101", "102", "103", "104"],
            expectedCurrent: "101"
        },
        {
            readers: [readerB, readerC, readerD],
            expectedOrder: ["102", "103", "104"],
            expectedCurrent: "102"
        },
        {
            readers: [readerB, readerD],
            expectedOrder: ["102", "104"],
            expectedCurrent: "102"
        },
        {
            readers: [readerE, readerB, readerD],
            expectedOrder: ["102", "104", "105"],
            expectedCurrent: "102"
        },
        {
            readers: [readerE, readerD],
            expectedOrder: ["104", "105"],
            expectedCurrent: "104"
        },
        {
            readers: [readerE],
            expectedOrder: ["105"],
            expectedCurrent: "105"
        },
        {
            readers: [],
            expectedOrder: [],
            expectedCurrent: null
        },
        {
            readers: [readerF],
            expectedOrder: ["106"],
            expectedCurrent: "106"
        }
    ];

    updates.forEach((update, index) => {
        state = reconcileCarouselState(
            state,
            update.readers
        );

        assert.deepEqual(
            state.readerOrder,
            update.expectedOrder,
            `Incorrect order at update ${index + 1}`
        );

        assert.equal(
            state.currentReaderId,
            update.expectedCurrent,
            `Incorrect selection at update ${index + 1}`
        );

        if (state.readerOrder.length === 0) {
            assert.equal(state.currentReaderId, null);
        } else {
            assert.ok(
                state.readerOrder.includes(
                    state.currentReaderId
                )
            );
        }

        assert.equal(
            new Set(state.readerOrder).size,
            state.readerOrder.length
        );
    });
});

test("reconcileCarouselState: does not mutate previous state", () => {
    const previousState = Object.freeze({
        readerOrder: Object.freeze([
            "101", "102", "103"
        ]),
        currentReaderId: "102"
    });

    const readers = Object.freeze([
        readerA,
        readerC,
        readerD
    ]);

    const result = reconcileCarouselState(
        previousState,
        readers
    );

    assert.deepEqual(result, {
        readerOrder: ["101", "103", "104"],
        currentReaderId: "103"
    });

    assert.deepEqual(previousState, {
        readerOrder: ["101", "102", "103"],
        currentReaderId: "102"
    });

    assert.notEqual(result, previousState);
});

// ========================================
// Carousel advancement
// ========================================

test("advanceCarouselState: preserves empty state", () => {
    const state = createCarouselState([]);

    const result = advanceCarouselState(state);

    assert.equal(result, state);
    assert.equal(result.currentReaderId, null);
});

test("advanceCarouselState: preserves single-reader state", () => {
    const state = createCarouselState([
        readerA
    ]);

    const result = advanceCarouselState(state);

    assert.equal(result, state);
    assert.equal(result.currentReaderId, "101");
});

test("advanceCarouselState: advances to next reader", () => {
    const state = createCarouselState([
        readerA,
        readerB,
        readerC
    ]);

    const result = advanceCarouselState(state);

    assert.deepEqual(result, {
        readerOrder: ["101", "102", "103"],
        currentReaderId: "102"
    });

    assert.notEqual(result, state);
});

test("advanceCarouselState: wraps around rotation", () => {
    let state = createCarouselState([
        readerA,
        readerB,
        readerC
    ]);

    state = advanceCarouselState(state);
    state = advanceCarouselState(state);
    state = advanceCarouselState(state);

    assert.equal(state.currentReaderId, "101");
});

test("advanceCarouselState: does not mutate previous state", () => {
    const state = Object.freeze({
        readerOrder: Object.freeze([
            "101", "102", "103"
        ]),
        currentReaderId: "101"
    });

    const result = advanceCarouselState(state);

    assert.equal(state.currentReaderId, "101");
    assert.equal(result.currentReaderId, "102");

    assert.deepEqual(
        state.readerOrder,
        ["101", "102", "103"]
    );

    assert.equal(
        result.readerOrder,
        state.readerOrder
    );

    assert.notEqual(result, state);
});
