export const DEFAULT_ROTATION_INTERVAL = 5000;

export function normalizeRotationInterval(
    interval = DEFAULT_ROTATION_INTERVAL
) {
    if (
        !Number.isFinite(interval) ||
        interval <= 0 ||
        interval > 2147483647
    ) {
        return DEFAULT_ROTATION_INTERVAL;
    }

    return Math.max(1, Math.floor(interval));
}

export function getReaderIds(readers = []) {
    return [...new Set(
        readers.map(reader => reader.id)
    )];
}

export function createCarouselState(readers = []) {
    const readerOrder = getReaderIds(readers);

    return {
        readerOrder,
        currentReaderId: readerOrder[0] ?? null
    };
}

export function reconcileReaderOrder(
    previousOrder = [],
    incomingReaderIds = []
) {
    const incomingIdSet = new Set(incomingReaderIds);

    const retainedReaders = previousOrder.filter(
        id => incomingIdSet.has(id)
    );

    const retainedIdSet = new Set(retainedReaders);

    const newReaders = [...incomingIdSet].filter(
        id => !retainedIdSet.has(id)
    );

    return [...retainedReaders, ...newReaders];
}

export function getNextReaderId(
    readerOrder = [],
    currentReaderId = null
) {
    if (readerOrder.length === 0) {
        return null;
    }

    const currentIndex = readerOrder.indexOf(
        currentReaderId
    );

    if (currentIndex === -1) {
        return readerOrder[0];
    }

    const nextIndex =
        (currentIndex + 1) % readerOrder.length;

    return readerOrder[nextIndex];
}

export function getReplacementReaderId(
    previousOrder = [],
    nextOrder = [],
    removedReaderId = null
) {
    if (nextOrder.length === 0) {
        return null;
    }

    const removedIndex = previousOrder.indexOf(
        removedReaderId
    );

    if (removedIndex === -1) {
        return nextOrder[0];
    }

    const nextIdSet = new Set(nextOrder);

    for (
        let offset = 1;
        offset < previousOrder.length;
        offset++
    ) {
        const candidateIndex =
            (removedIndex + offset) %
            previousOrder.length;

        const candidateId =
            previousOrder[candidateIndex];

        if (nextIdSet.has(candidateId)) {
            return candidateId;
        }
    }

    return nextOrder[0];
}

export function reconcileCarouselState(
    previousState,
    readers = []
) {
    const incomingReaderIds = getReaderIds(readers);

    const readerOrder = reconcileReaderOrder(
        previousState.readerOrder,
        incomingReaderIds
    );

    let currentReaderId =
        previousState.currentReaderId;

    if (readerOrder.length === 0) {
        currentReaderId = null;
    } else if (!readerOrder.includes(currentReaderId)) {
        currentReaderId = getReplacementReaderId(
            previousState.readerOrder,
            readerOrder,
            currentReaderId
        );
    }

    const orderUnchanged =
        previousState.readerOrder.length ===
            readerOrder.length &&
        previousState.readerOrder.every(
            (id, index) => id === readerOrder[index]
        );

    if (
        orderUnchanged &&
        currentReaderId === previousState.currentReaderId
    ) {
        return previousState;
    }

    return {
        readerOrder,
        currentReaderId
    };
}

export function advanceCarouselState(state) {
    const nextReaderId = getNextReaderId(
        state.readerOrder,
        state.currentReaderId
    );

    if (nextReaderId === state.currentReaderId) {
        return state;
    }

    return {
        ...state,
        currentReaderId: nextReaderId
    };
}