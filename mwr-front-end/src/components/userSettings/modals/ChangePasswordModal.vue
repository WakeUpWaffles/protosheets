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
    let isSubmitting = ref(false)

    const userStore = useUserStore();

    /**
     * Validate password strength requirements
     * Requirements: 8+ chars, uppercase, lowercase, number, special char
     * Must meet at least 4 requirements
     */
    function validatePasswordStrength(password) {
        const requirements = {
            minLength: password.length >= 8,
            hasUppercase: /[A-Z]/.test(password),
            hasLowercase: /[a-z]/.test(password),
            hasNumber: /\d/.test(password),
        };
        
        const passed = Object.values(requirements).filter(Boolean).length;
        
        return {
            isValid: passed >= 4,
            score: passed,
            requirements
        };
    }

    const passwordStrength = computed(() => {
        return validatePasswordStrength(newPass.value);
    });

    function changePassword(){
        if(!isMatching.value){
            getToast().warning('New password not matching')
            return;
        }
        
        if(!passwordStrength.value.isValid){
            getToast().error('Password does not meet complexity requirements');
            return;
        }
        
        // Prevent double submissions
        if(isSubmitting.value) return;
        
        isSubmitting.value = true
        
        // Reset flags before sending request
        userStore.flags.passwordChangeSuccessful = null
        userStore.flags.passwordChangeError = null
        
        // Topic #10: Get CSRF token for protected operation
        const csrfToken = localStorage.getItem('csrfToken')
        
        // Emit password change request with CSRF token
        socket.emit('changePassword', userStore.username, oldPass.value, newPass.value, csrfToken)
        
        // Wait for socket response with longer timeout to account for network latency
        userStore.validatePasswordChange().then(res => {
            isSubmitting.value = false
            if(res){
                // Clear fields on success
                oldPass.value = ''
                newPass.value = ''
                rNewPass.value = ''
                getToast().success('Password changed successfully')
                emit('confirm')
            }else{
                const error = userStore.flags.passwordChangeError || 'Failed to change password'
                getToast().error(error)
            }
        }).catch(err => {
            isSubmitting.value = false
            getToast().error('Old Password Wrong or another error')
        })
    }

    const isMatching = computed(()=> {
        if(rNewPass.value.length === 0){
            return false;
        }
        return newPass.value === rNewPass.value
    })

    const canSubmit = computed(() => {
        return isMatching.value && passwordStrength.value.isValid && !isSubmitting.value;
    })

    function getStrengthColor(score) {
        if (score <= 1) return '#ff4444';      // Red
        if (score <= 2) return '#ff9944';      // Orange
        if (score <= 3) return '#ffdd44';      // Yellow
        return '#44dd44';                      // Green
    }

</script>


<template>
    <VueFinalModal
    class="confirm-modal"
    content-class="confirm-modal-content"
    overlay-transition="vfm-fade"
    content-transition="vfm-fade">
        <div class="password-change-form">
            <div class="form-group">
                <label>Old Password:</label>
                <input v-model="oldPass" type="password" placeholder="Enter current password">
            </div>
            
            <div class="form-group">
                <label>New Password:</label>
                <input v-model="newPass" type="password" placeholder="Enter new password">
                
                <!-- Password Strength Indicator -->
                <div v-if="newPass.length > 0" class="strength-container">
                    <div class="strength-bar-container">
                        <div 
                            class="strength-bar" 
                            :style="{
                                width: (passwordStrength.score * 25) + '%',
                                backgroundColor: getStrengthColor(passwordStrength.score)
                            }">
                        </div>
                    </div>
                    <span class="strength-text">Strength: {{ passwordStrength.score }}/4</span>
                </div>
                
                <!-- Password Requirements Checklist -->
                <div v-if="newPass.length > 0" class="requirements-checklist">
                    <p v-if="!passwordStrength.requirements.minLength" class="requirement unmet">✗ At least 8 characters</p>
                    <p v-else class="requirement met">✓ At least 8 characters</p>
                    
                    <p v-if="!passwordStrength.requirements.hasUppercase" class="requirement unmet">✗ At least one uppercase letter</p>
                    <p v-else class="requirement met">✓ At least one uppercase letter</p>
                    
                    <p v-if="!passwordStrength.requirements.hasLowercase" class="requirement unmet">✗ At least one lowercase letter</p>
                    <p v-else class="requirement met">✓ At least one lowercase letter</p>
                    
                    <p v-if="!passwordStrength.requirements.hasNumber" class="requirement unmet">✗ At least one number</p>
                    <p v-else class="requirement met">✓ At least one number</p>
                </div>
            </div>
            
            <div class="form-group">
                <label>Repeat New Password:</label>
                <input 
                    :class="{'notMatching': newPass.length > 0 && !isMatching, 'Matching': isMatching && newPass.length > 0}" 
                    v-model="rNewPass" 
                    type="password"
                    placeholder="Repeat new password">
                <span v-if="newPass.length > 0 && !isMatching" class="mismatch-warning">Passwords do not match</span>
            </div>
            
            <div class="button-group">
                <button 
                    @click="changePassword" 
                    :disabled="!canSubmit"
                    :class="{'disabled': !canSubmit}">
                    {{ isSubmitting ? 'Changing Password...' : 'Confirm' }}
                </button>
            </div>
        </div>
    </VueFinalModal>
</template>

<style scoped>
.password-change-form {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 20px;
}

.form-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.form-group label {
    font-weight: 600;
    color: var(--color-text, #333);
    font-size: 14px;
}

.form-group input {
    padding: 10px 12px;
    border: 2px solid var(--color-border, #ddd);
    border-radius: 4px;
    font-size: 14px;
    transition: border-color 0.2s;
}

.form-group input:focus {
    outline: none;
    border-color: var(--color-primary, #007bff);
}

.notMatching {
    background-color: rgba(255, 68, 68, 0.1);
    border-color: #ff4444 !important;
}

.Matching {
    background-color: rgba(68, 221, 68, 0.1);
    border-color: #44dd44 !important;
}

.mismatch-warning {
    color: #ff4444;
    font-size: 12px;
    font-weight: 500;
}

.strength-container {
    margin-top: 12px;
}

.strength-bar-container {
    width: 100%;
    height: 8px;
    background-color: var(--color-border, #ddd);
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 6px;
}

.strength-bar {
    height: 100%;
    border-radius: 4px;
    transition: width 0.3s ease, background-color 0.3s ease;
}

.strength-text {
    font-size: 12px;
    font-weight: 600;
    color: var(--color-text, #333);
    display: block;
}

.requirements-checklist {
    margin-top: 12px;
    padding: 12px;
    background-color: rgba(0, 0, 0, 0.02);
    border-radius: 4px;
    border: 1px solid var(--color-border, #ddd);
}

.requirement {
    margin: 6px 0;
    font-size: 13px;
    display: flex;
    align-items: center;
}

.requirement.met {
    color: #44dd44;
    font-weight: 500;
}

.requirement.unmet {
    color: #ff9944;
    font-weight: 500;
}

.button-group {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 10px;
}

.button-group button {
    padding: 10px 24px;
    border: none;
    border-radius: 4px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    background-color: var(--color-primary, #007bff);
    color: white;
    transition: background-color 0.2s, opacity 0.2s;
}

.button-group button:hover:not(.disabled) {
    background-color: var(--color-primary-hover, #0056b3);
}

.button-group button.disabled {
    opacity: 0.5;
    cursor: not-allowed;
    background-color: var(--color-border, #ddd);
}
</style>