<#import "template.ftl" as layout>
<#import "register-commons.ftl" as registerCommons>
<#assign attrs = (profile.attributesByName)!{}>
<#assign knownAttributes = ["firstName", "lastName", "email", "username"]>

<#-- Campo de texto con etiqueta, marca de obligatorio y error accesible. -->
<#macro field name label type="text" autocomplete="on" full=false dir="">
    <#local attribute = attrs[name]!{}>
    <#local hasError = messagesPerField.existsError(name)>
    <div class="oid-field<#if full> oid-field--full</#if>">
        <label for="${name}" class="oid-label">${label}<#if (attribute.required)!false> <span class="oid-required" aria-hidden="true">*</span></#if></label>
        <input id="${name}" name="${name}" type="${type}" class="oid-input" value="${(attribute.value)!''}"
               autocomplete="${autocomplete}"<#if dir?has_content> dir="${dir}"</#if>
               <#if (attribute.required)!false>aria-required="true"</#if>
               <#if (attribute.readOnly)!false>readonly</#if>
               <#if hasError>aria-invalid="true" aria-describedby="input-error-${name}"</#if> />
        <#if hasError>
            <span id="input-error-${name}" class="oid-field-error">${kcSanitize(messagesPerField.get(name))?no_esc}</span>
        </#if>
    </div>
</#macro>

<#-- Contraseña con botón de visibilidad. -->
<#macro passwordField name label>
    <#local hasError = messagesPerField.existsError(name)>
    <div class="oid-field">
        <label for="${name}" class="oid-label">${label} <span class="oid-required" aria-hidden="true">*</span></label>
        <div class="oid-password" dir="ltr">
            <input id="${name}" name="${name}" type="password" class="oid-input" autocomplete="new-password" aria-required="true"
                   <#if hasError>aria-invalid="true" aria-describedby="input-error-${name}"</#if> />
            <button type="button" class="oid-password-toggle" aria-controls="${name}" aria-pressed="false"
                    aria-label="${msg('showPassword')}" data-oid-password-toggle hidden>
                <i class="oid-icon-eye" aria-hidden="true"></i>
            </button>
        </div>
        <#if hasError>
            <span id="input-error-${name}" class="oid-field-error">${kcSanitize(messagesPerField.get(name))?no_esc}</span>
        </#if>
    </div>
</#macro>

<@layout.registrationLayout displayMessage=messagesPerField.exists('global') displayRequiredFields=true; section>
    <#if section = "header">
        <#if messageHeader??>
            ${kcSanitize(msg("${messageHeader}"))?no_esc}
        <#else>
            Crear cuenta - OpenIoTData
        </#if>
    <#elseif section = "form">
        <form id="kc-register-form" class="oid-form" action="${url.registrationAction}" method="post" data-oid-submit-once novalidate>
            <div class="oid-grid">
                <@field name="firstName" label=msg("firstName") autocomplete="given-name"/>
                <@field name="lastName" label=msg("lastName") autocomplete="family-name"/>
                <@field name="email" label=msg("email") type="email" autocomplete="email" full=true dir="ltr"/>
                <#if !realm.registrationEmailAsUsername>
                    <@field name="username" label=msg("username") autocomplete="username" full=true dir="ltr"/>
                </#if>

                <#-- Atributos adicionales del perfil de usuario declarativo, si el realm los define. -->
                <#if profile?? && profile.attributes??>
                    <#list profile.attributes as attribute>
                        <#if attribute.name == 'locale'>
                            <#-- Igual que "base": el idioma se guarda con el idioma actual de la interfaz. -->
                            <#if realm.internationalizationEnabled && locale.currentLanguageTag?has_content>
                                <input type="hidden" id="locale" name="locale" value="${locale.currentLanguageTag}"/>
                            </#if>
                        <#elseif !knownAttributes?seq_contains(attribute.name)>
                            <@field name=attribute.name label=advancedMsg(attribute.displayName!attribute.name) full=true/>
                        </#if>
                    </#list>
                </#if>

                <#if passwordRequired??>
                    <@passwordField name="password" label=msg("password")/>
                    <@passwordField name="password-confirm" label=msg("passwordConfirm")/>
                </#if>
            </div>

            <@registerCommons.termsAcceptance/>

            <#if recaptchaRequired?? && (recaptchaVisible!false)>
                <div class="oid-field">
                    <div class="g-recaptcha" data-size="compact" data-sitekey="${recaptchaSiteKey}" data-action="${recaptchaAction}"></div>
                </div>
            </#if>

            <div id="kc-form-buttons" class="oid-actions">
                <#if recaptchaRequired?? && !(recaptchaVisible!false)>
                    <script>
                        function onSubmitRecaptcha(token) {
                            document.getElementById("kc-register-form").requestSubmit();
                        }
                    </script>
                    <button class="oid-button oid-button--primary oid-button--block g-recaptcha" type="submit"
                            data-sitekey="${recaptchaSiteKey}" data-callback="onSubmitRecaptcha" data-action="${recaptchaAction}">Registrarse</button>
                <#else>
                    <button class="oid-button oid-button--primary oid-button--block" type="submit">Registrarse</button>
                </#if>
            </div>

            <p class="oid-switch">
                ¿Ya tienes una cuenta? <a class="oid-link" href="${url.loginUrl}">Iniciar sesión</a>
            </p>
        </form>
    </#if>
</@layout.registrationLayout>
