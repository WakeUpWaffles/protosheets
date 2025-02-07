import DOMPurify from 'dompurify';
import { useToast } from 'vue-toast-notification';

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

/**
Sanitize an HTML string by removing potentially unsafe content.
This function ensures that only safe, self-closing tags remain in the output.
@param {String} html - The HTML document to be cleaned
@returns {String} A sanitized version of the input HTML with harmful elements removed.
              If an invalid or non-HTML string is passed, it will automatically be converted to HTML before processing.
*/
export function sanitize(html){
    return DOMPurify.sanitize(html);
}

let toast = undefined
/**
 * Singleton to use the vue toast notification across the app
 * @returns {ToastPluginApi} used to display toast messages
 */
export function getToast(){
    if(!toast){
        toast = useToast({
            position: 'top-right',
            duration: 0
        })
    }
    return toast;
}