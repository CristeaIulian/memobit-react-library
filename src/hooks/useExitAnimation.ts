import { type RefCallback, type RefObject, useCallback } from 'react';

import { playExitAnimation } from '../helpers/playExitAnimation';

/**
 * Lets an element animate as it leaves the page, whether its component stops rendering it or is unmounted itself.
 * Put the returned ref on the element and give `leavingClass` a CSS animation that ends in the hidden state
 * (`forwards`). Pass `ref` as well when the component also reads the element.
 */
export const useExitAnimation = <T extends HTMLElement>(leavingClass: string, ref?: RefObject<T | null>): RefCallback<T> =>
    useCallback(
        element => {
            if (!element) return;
            if (ref) ref.current = element;

            return () => {
                if (ref) ref.current = null;
                playExitAnimation(element, leavingClass);
            };
        },
        [leavingClass, ref]
    );
