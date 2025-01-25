/**
 * Sets an element's class to activeClass, removing the class from all other elements
 * already using it. Element determined by event.target
 * @param {String} activeClass CSS class for an active item.
 * @param {Event} event Trigger event. event.target is the new 'active' item.
 */
export function setElemActive(activeClass, event) {
    let activeItems = document.getElementsByClassName(activeClass);
    if(activeItems.length > 0) {
        for(var index = 0; index < activeItems.length; index++) {
            activeItems[index].classList.remove(activeClass);
        }
    }
    event.target.classList.add(activeClass);
}

/**
 * Generates a random whole-integer up to the max value.
 * @param {number} max Ceiling value for random int. 
 * @returns {number} Random integer within max (inclusive).
 */
export function getRandomInt(max) {
    return Math.floor(Math.random() * max);
}