import {
    createCarouselState,
    reconcileCarouselState,
    advanceCarouselState,
    normalizeRotationInterval
} from "../src/app/lib/carouselState.js";

const readerA = {
    id: "101",
    username: "cozyreader",
    currentPage: 128
};

const readerB = {
    id: "102",
    username: "bookishbee",
    currentPage: 245
};

const readerC = {
    id: "103",
    username: "moonlightreads",
    currentChapter: 12
};

const readerD = {
    id: "104",
    username: "readingfox",
    currentPage: 50
};

let readers = [
    readerA,
    readerB,
    readerC
];

let state = createCarouselState(readers);

function logState(label) {
    console.log(`\n${label}`);

    console.log(
        "Reader order:",
        state.readerOrder
    );

    console.log(
        "Current reader:",
        state.currentReaderId
    );
}

logState("Test 1: Initial state");

state = advanceCarouselState(state);

logState("Test 2: Advance to next reader");

const previousState = state;

readers = readers.map(reader =>
    reader.id === "102"
        ? {
            ...reader,
            currentPage: 300
        }
        : reader
);

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 3: Update reading progress");

console.log(
    "Same state reference:",
    state === previousState
);

readers = [...readers, readerD];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 4: New reader joins");

readers = [...readers].reverse();

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 5: Incoming array reordered");

readers = readers.filter(
    reader => reader.id !== "101"
);

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 6: Another reader leaves");

readers = readers.filter(
    reader => reader.id !== "102"
);

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 7: Current reader leaves");

state = advanceCarouselState(state);

logState("Test 8: Advance to last reader");

state = advanceCarouselState(state);

logState("Test 9: Wrap around");

readers = readers.filter(
    reader => reader.id !== "104"
);

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 10: Single reader remains");

const singleReaderState = state;

state = advanceCarouselState(state);

console.log(
    "Same state reference:",
    state === singleReaderState
);

readers = [];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 11: All readers removed");

readers = [readerA];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 12: Reader joins empty carousel");

readers = [
    readerA,
    readerB,
    readerC,
    readerD
];

state = createCarouselState(readers);

state = advanceCarouselState(state);

logState("Test 13: Before multiple removals");

readers = [readerA, readerD];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 13: After multiple removals");

readers = [
    readerA,
    readerB,
    readerC,
    readerD
];

state = createCarouselState(readers);

state = advanceCarouselState(state);
state = advanceCarouselState(state);
state = advanceCarouselState(state);

logState("Test 14: Before wraparound replacement");

readers = [readerA, readerB];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 14: After wraparound replacement");

const readerE = {
    id: "105",
    username: "quietreader"
};

const readerF = {
    id: "106",
    username: "nightreader"
};

readers = [readerA, readerB, readerC];

state = createCarouselState(readers);

state = advanceCarouselState(state);

readers = [readerE, readerF];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 15: All previous readers replaced");

readers = [readerA, readerB, readerC];

state = createCarouselState(readers);

state = advanceCarouselState(state);

readers = [readerA, readerC];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 16: Current reader finishes");

readers = [
    readerA,
    {
        ...readerB,
        bookTitle: "The Hobbit"
    },
    readerC
];

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 16: Finished reader rejoins");

readers = [readerA, readerB, readerC];

state = createCarouselState(readers);

state = advanceCarouselState(state);

const beforeBookReplacement = state;

readers = readers.map(reader =>
    reader.id === "102"
        ? {
            ...reader,
            bookTitle: "The Hobbit",
            currentPage: null
        }
        : reader
);

state = reconcileCarouselState(
    state,
    readers
);

logState("Test 17: Active book replacement");

console.log(
    "Same state reference:",
    state === beforeBookReplacement
);

readers = [
    readerA,
    readerB,
    readerA,
    readerC,
    readerB
];

state = createCarouselState(readers);

logState("Test 18: Duplicate reader IDs");

readers = [readerA, readerB, readerC];

state = createCarouselState(readers);

const rapidUpdates = [
    [readerA, readerB, readerC, readerD],
    [readerB, readerC, readerD],
    [readerB, readerD],
    [readerE, readerB, readerD],
    [readerE, readerD],
    [readerE],
    [],
    [readerF]
];

rapidUpdates.forEach((nextReaders, index) => {
    readers = nextReaders;

    state = reconcileCarouselState(
        state,
        readers
    );

    logState(
        `Test 19: Rapid update ${index + 1}`
    );
});

console.log("\nTest 20: Interval normalization");

const testIntervals = [
    5000,
    10000,
    2500.8,
    0,
    -1000,
    NaN,
    Infinity,
    "3000",
    null,
    undefined,
    2147483648
];

testIntervals.forEach(value => {
    console.log(
        typeof value,
        value,
        "=>",
        normalizeRotationInterval(value)
    );
});