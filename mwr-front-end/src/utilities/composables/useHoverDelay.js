import { onUnmounted, ref } from 'vue';

/**
 * Composable for showing a popup/tooltip after a hover delay, cancelable if the mouse leaves early.
 * Pairs well with GenericPopup.vue's `show` prop.
 * @param {number} delay Hover delay in milliseconds before `show` becomes true. Defaults to 400.
 * @returns {{show: import('vue').Ref<boolean>, schedule: Function, cancel: Function}}
 */
export function useHoverDelay(delay = 400) {
    const show = ref(false);
    const timeout = ref(null);

    /**
     * Start the hover delay timer that will set `show` to true. Clears any previously pending
     * timer first, since mouseover bubbles from child elements and can fire repeatedly while
     * hovering the same target, which would otherwise leak stacked timeouts.
     */
    function schedule() {
        clearTimeout(timeout.value);
        timeout.value = setTimeout(() => { show.value = true; }, delay);
    }

    /**
     * Cancel the pending hover delay (if any) and hide the popup.
     */
    function cancel() {
        clearTimeout(timeout.value);
        show.value = false;
    }

    // Prevent a pending timer from setting `show` after the component using it is gone.
    onUnmounted(() => clearTimeout(timeout.value));

    return { show, schedule, cancel };
}
