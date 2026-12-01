<#import "template.ftl" as layout>
<#import "passkeys.ftl" as passkeys>
<#assign credentialsError = messagesPerField.existsError('username','password')>
<@layout.registrationLayout displayMessage=!credentialsError displayInfo=realm.password && realm.registrationAllowed && !registrationDisabled??; section>
    <#if section = "header">
        Login - OpenIoTData
    <#elseif section = "form">
        <#if realm.password>
            <form id="kc-form-login" class="oid-form" action="${url.loginAction}" method="post" data-oid-submit-once novalidate>
                <#if credentialsError>
                    <div id="input-error" class="oid-alert oid-alert--error" role="alert">
                        <span class="oid-alert__text">${kcSanitize(messagesPerField.getFirstError('username','password'))?no_esc}</span>
                    </div>
                </#if>

                <#if !usernameHidden??>
                    <div class="oid-field">
                        <label for="username" class="oid-label"><#if !realm.loginWithEmailAllowed>${msg("username")}<#elseif !realm.registrationEmailAsUsername>${msg("usernameOrEmail")}<#else>${msg("email")}</#if></label>
                        <input id="username" class="oid-input" name="username" value="${(login.username!'')}" type="text"
                               autofocus autocapitalize="none" spellcheck="false" dir="ltr"
                               autocomplete="${(enableWebAuthnConditionalUI?has_content)?then('username webauthn', 'username')}"
                               <#if credentialsError>aria-invalid="true" aria-describedby="input-error"</#if> />
                    </div>
                </#if>

                <div class="oid-field">
                    <label for="password" class="oid-label">${msg("password")}</label>
                    <div class="oid-password" dir="ltr">
                        <input id="password" class="oid-input" name="password" type="password" autocomplete="current-password"
                               <#if usernameHidden??>autofocus</#if>
                               <#if credentialsError>aria-invalid="true" aria-describedby="input-error"</#if> />
                        <button type="button" class="oid-password-toggle" aria-controls="password" aria-pressed="false"
                                aria-label="${msg('showPassword')}" data-oid-password-toggle hidden>
                            <i class="oid-icon-eye" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>

                <#if (realm.rememberMe && !usernameHidden??) || realm.resetPasswordAllowed>
                    <div class="oid-form-options">
                        <#if realm.rememberMe && !usernameHidden??>
                            <label class="oid-check" for="rememberMe">
                                <input id="rememberMe" name="rememberMe" type="checkbox" class="oid-checkbox" <#if login.rememberMe??>checked</#if>>
                                <span>${msg("rememberMe")}</span>
                            </label>
                        </#if>
                        <#if realm.resetPasswordAllowed>
                            <a class="oid-link" href="${url.loginResetCredentialsUrl}">${msg("doForgotPassword")}</a>
                        </#if>
                    </div>
                </#if>

                <div id="kc-form-buttons" class="oid-actions">
                    <input type="hidden" id="id-hidden-input" name="credentialId" <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>/>
                    <button class="oid-button oid-button--primary oid-button--block" name="login" id="kc-login" type="submit">Ingresar</button>
                </div>
            </form>
        </#if>
        <@passkeys.conditionalUIData />
    <#elseif section = "info">
        <#if realm.password && realm.registrationAllowed && !registrationDisabled??>
            <p id="kc-registration" class="oid-switch">
                ¿No tienes cuenta? <a class="oid-link" href="${url.registrationUrl}">Crear cuenta</a>
            </p>
        </#if>
    <#elseif section = "socialProviders">
        <#if realm.password && social?? && social.providers?has_content>
            <div id="kc-social-providers" class="oid-social">
                <h2 class="oid-social__title">${msg("identity-provider-login-label")}</h2>
                <ul class="oid-social__list">
                    <#list social.providers as p>
                        <li>
                            <a id="social-${p.alias}" class="oid-button oid-button--secondary oid-button--block" href="${p.loginUrl}">${p.displayName!}</a>
                        </li>
                    </#list>
                </ul>
            </div>
        </#if>
    </#if>
</@layout.registrationLayout>
