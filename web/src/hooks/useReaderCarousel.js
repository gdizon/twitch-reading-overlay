
"use client";

import { useState, useEffect } from "react";

import {
    DEFAULT_ROTATION_INTERVAL,
    normalizeRotationInterval,
    createCarouselState,
    reconcileCarouselState,
    advanceCarouselState
} from "../app/lib/carouselState";

const EMPTY_READERS = [];

export function useReaderCarousel(
    readers = EMPTY_READERS,
    interval = DEFAULT_ROTATION_INTERVAL
) {
    const rotationInterval =
        normalizeRotationInterval(interval);

    const [carouselState, setCarouselState] = useState(
        () => createCarouselState(readers)
    );

    const reconciledState = reconcileCarouselState(
        carouselState,
        readers
    );

    if (reconciledState !== carouselState) {
        setCarouselState(reconciledState);
    }

    const {
        readerOrder,
        currentReaderId
    } = reconciledState;

    const readerCount = readerOrder.length;

    const canRotate = readerCount > 1;

    const activeIndex = readerOrder.indexOf(
        currentReaderId
    );

    const currentReader = readers.find(
        reader => reader.id === currentReaderId
    ) ?? null;

    useEffect(() => {
        if (!canRotate || currentReaderId === null) {
            return;
        }

        let cancelled = false;

        const timer = setTimeout(() => {
            if (cancelled) {
                return;
            }

            setCarouselState(previousState => {
                if (
                    previousState.readerOrder.length <= 1 ||
                    previousState.currentReaderId !==
                        currentReaderId
                ) {
                    return previousState;
                }

                return advanceCarouselState(previousState);
            });
        }, rotationInterval);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };

    }, [canRotate, currentReaderId, rotationInterval]);

    return {
        currentReader,
        currentReaderId,
        readerOrder,
        readerCount,
        activeIndex
    };
}
