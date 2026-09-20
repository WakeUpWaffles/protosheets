import DOMPurify from 'dompurify';
import { useToast } from 'vue-toast-notification';
import { ref } from 'vue';

// Shared flag to suppress the currentCampaignShared -> server sync watcher.
// Set to true before programmatically resetting/patching currentCampaignShared
// (e.g. leaving a campaign, closing the edit modal, applying a remote update)
// so those non-user-driven changes aren't echoed back to the server as saves.
export const suppressCampaignSharedSync = ref(false);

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


function checkValueInList(list, checkValue, id){
    return list.some(entry => entry[checkValue] === id);
}

/**
 * 
 * Generates a unique identifier based on a prefix and random characters,
 * ensuring it doesn't match any values in a check list if specified.
 * 
 * @param {string} prefix - An optional string prefix for the ID.
 * @param {list} checkAgainst - An optional array of values to ensure the generated ID doesn't match.
 * @param {string} checkValue - An optional value to exclude from random generation part, does nothing if checkAgainst is not specified.
 * @returns {string} A unique identifier combining the prefix and a random hex string.
 */
export function getNewId(prefix="", checkAgainst=[], checkValue=""){
    let id = "";
    do{
        id = prefix + Math.random().toString(16).slice(prefix.length);
    }while(checkAgainst &&                                                      //no need to check if there is nothing wanted to check against
        ((checkValue && checkValueInList(checkAgainst, checkValue, id)) ||      //if wanted to check against list of objects
        (!checkValue && checkAgainst.includes(id))                              //if wanted to check against list of strings
    ))
    return id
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

/**
 * Parse an item database description into an ordered list of text/table sections.
 * Tables are delimited by <table>...</table> with comma-separated rows separated by newlines,
 * the first and last rows of which are discarded (opening/closing markers).
 * @param {string} desc Raw description string from the item database.
 * @returns {Array<{type: 'text'|'table', body: string|string[][]}>} Ordered list of sections to render.
 */
export function formatDescription(desc){
    let entries = []

    if(!desc){
        return entries;
    }

    if(desc.indexOf("<table>") !== -1){
        while(desc.indexOf("<table>", 0) >= 0){
            entries.push({'type': 'text', 'body': desc.substring(0, desc.indexOf('<table>'))})
            desc = desc.replace(desc.substring(0, desc.indexOf('<table>')), '')
            let subTable = desc.substring(desc.indexOf("<table>"), desc.indexOf("</table>") + 8)
            desc = desc.replace(subTable, '')
            let tableArray = subTable.split('\n');
            for(let row in tableArray){

                tableArray[row] = tableArray[row].split(',')
            }
            tableArray.shift();
            tableArray.pop();
            entries.push({'type': 'table', 'body': tableArray})
        }
        entries.push({'type': 'text', 'body': desc})
    }else{
        entries.push({'type': 'text', 'body': desc})
    }
    return entries;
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