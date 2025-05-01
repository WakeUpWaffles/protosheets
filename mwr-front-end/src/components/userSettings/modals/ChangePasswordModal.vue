<script setup>
    import { computed, ref } from 'vue';
    import { VueFinalModal } from 'vue-final-modal';
    import { socket } from "@/utilities/socket";
    import { useUserStore } from '@/stores/user';
import { getToast } from '../../../utilities/library';

    const emit = defineEmits([
        'confirm'
    ])

    let oldPass = ref('')
    let newPass = ref('')
    let rNewPass = ref('')

    
    const userStore = useUserStore();

    function changePassword(){
        if(isMatching.value){
            socket.emit('changePassword', userStore.username, oldPass.value, newPass.value)
            userStore.validatePasswordChange().then(res => {
                if(res){
                    emit('confirm')
                }else{
                    console.log('error')
                }
            }).catch(err => {
                getToast().warning('Old Password Wrong or another error')
            })
            
        }else{
            getToast().warning('New password not matching')
        }
    }

    const isMatching = computed(()=> {
        if(rNewPass.value.length === 0){
            return false;
        }
        return newPass.value === rNewPass.value
    })

</script>


<template>
    <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">
        Old Password:<input v-model="oldPass" type="password">
        New Password:<input v-model="newPass" type="password">
        Repeat New Password: <input :class="{'notMatching': !isMatching, 'Matching': isMatching}" v-model="rNewPass" type="password">
        <button @click="changePassword">Confirm</button>
    </VueFinalModal>
</template>

<style>
.notMatching{
    background-color: red;
}
.Matching{
    background-color: greenyellow;
}

</style>