<script setup>
import { usePlayerStore } from '@/stores/player'
import { useUserStore } from '@/stores/user'
import Quill from 'quill'
import { onMounted, onUnmounted, toRaw, watch } from 'vue';
var Delta = Quill.import('delta');


var editor = null;
const playerStore = usePlayerStore();
const userStore = useUserStore();
let currentSelection = {index: 0, length: 0};

// playerStore.$subscribe((mutation, state) => {
//     if(editor !== null){
//         let rawBackstory = new Delta();
//         rawBackstory = rawBackstory.compose(toRaw(state.Backstory));
//         editor.setContents(rawBackstory);
//     }
// })

// // Only apply *remote* changes into the editor, and do it as a minimal diff.
// watch(
//   () => playerStore.Backstory,
//   (newData) => {
//     if (!editor) return;
//     if (suppressWatcher) return; // ignore local writes from this tab

//     const target = new Delta(newData || { ops: [] });
//     const current = editor.getContents();
//     const diff = current.diff(target);

//     if (diff && diff.ops && diff.ops.length) {
//       // Minimal patch preserves selection and IME state
//       editor.updateContents(diff, 'silent');
//     }
//   },
//   { deep: false } // shallow is sufficient; we replace the whole object
// );


let suppressWatcher = false; // prevents echo loops
let hydrated = false;

// ---- 1) INITIAL HYDRATE (run once after editor is created) ----
function hydrateFromStore() {
  if (!editor) return;

  // playerStore.Backstory should be PLAIN JSON: { ops: [...] } or null/undefined
  const json = playerStore.Backstory && playerStore.Backstory.ops ? playerStore.Backstory : { ops: [] };
  const target = new Delta(json);

  // Ensure final newline
  const last = target.ops[target.ops.length - 1];
  if (!last || typeof last.insert !== 'string' || !last.insert.endsWith('\n')) {
    target.insert('\n');
  }

  suppressWatcher = true;
  editor.setContents(target, 'silent');
  hydrated = true;
  Promise.resolve().then(() => { suppressWatcher = false; });
}

// Call this after you construct `editor`:
onMounted(() => {
    var options = {
        theme: 'snow'
    }
    editor = new Quill('#editor', options);
    hydrateFromStore();

    // ---- 2) USER EDITS: SAVE CANONICAL JSON, NOT A DELTA INSTANCE ----
    editor.on('editor-change', (eventName, ...args) => {
    if (eventName === 'text-change') {
        const [, , source] = args;
        if (source === 'user') {
        const canonical = editor.getContents(); // { ops: [...] } plain JSON-ish

        // Optional: tiny debounce if you like
        suppressWatcher = true;
        // Store plain JSON ONLY
        playerStore.Backstory = { ops: canonical.ops };
        Promise.resolve().then(() => { suppressWatcher = false; });
        }
    } else if (eventName === 'selection-change') {
        const [range, oldRange, source] = args;
        if (source === 'silent' && (!range || (range.index === 0 && range.length === 0)) && oldRange) {
        editor.setSelection(oldRange, 'silent');
        }
    }
    });
});



// ---- 3) REMOTE CHANGES / OTHER WRITERS: APPLY MINIMAL DIFF ----
watch(
  () => playerStore.Backstory,
  (newData) => {
    if (!editor) return;
    if (suppressWatcher) return;

    const target = new Delta(newData && newData.ops ? newData : { ops: [] });

    // Ensure trailing newline before diff
    const last = target.ops[target.ops.length - 1];
    if (!last || typeof last.insert !== 'string' || !last.insert.endsWith('\n')) {
      target.insert('\n');
    }

    const current = editor.getContents(); // canonical current

    // If not hydrated (e.g., store loaded later), do a full set once
    if (!hydrated || current.length() <= 1) {
      suppressWatcher = true;
      editor.setContents(target, 'silent');
      hydrated = true;
      Promise.resolve().then(() => { suppressWatcher = false; });
      return;
    }

    const diff = current.diff(target);
    if (diff && diff.ops && diff.ops.length) {
      editor.updateContents(diff, 'silent');
    }
  },
  { deep: true }
);


</script>

<template>
    <div id="editor" style="height: 90%;">
        
    </div>
</template>

<style scoped>



</style>
