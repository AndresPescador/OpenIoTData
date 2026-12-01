<#--
  Plantilla maestra del tema openiotdata (Keycloak 26).
  Conserva la firma de la macro de "base" para que las vistas heredadas sigan funcionando
  y añade el isotipo BrandMark, los estilos del tema y el conmutador de contraseñas.
-->
<#import "footer.ftl" as loginFooter>
<#macro brandMark>
    <svg aria-hidden="true" focusable="false" class="oid-brand-mark" viewBox="0 0 40 40" fill="none">
        <path d="M7 12c7-7 19-7 26 0M11 17c5-5 13-5 18 0M16 22c2-2 6-2 8 0" />
        <path d="M8 23l12 6 12-6M8 28l12 6 12-6M8 18v14l12 6 12-6V18" />
    </svg>
</#macro>
<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html class="${properties.kcHtmlClass!}" lang="${lang}"<#if realm.internationalizationEnabled> dir="${(locale.rtl)?then('rtl','ltr')}"</#if>>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <meta name="color-scheme" content="light">
    <#if properties.meta?has_content>
        <#list properties.meta?split(' ') as meta>
            <meta name="${meta?split('==')[0]}" content="${meta?split('==')[1]}"/>
        </#list>
    </#if>
    <title><#if title?has_content>${title}<#else>${msg("loginTitle",(realm.displayName!'OpenIoTData'))}</#if></title>
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' fill='none' stroke='%230f7b50' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M7 12c7-7 19-7 26 0M11 17c5-5 13-5 18 0M16 22c2-2 6-2 8 0'/%3E%3Cpath d='M8 23l12 6 12-6M8 28l12 6 12-6M8 18v14l12 6 12-6V18'/%3E%3C/svg%3E">
    <#if properties.stylesCommon?has_content>
        <#list properties.stylesCommon?split(' ') as style>
            <link href="${url.resourcesCommonPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
    <#if properties.styles?has_content>
        <#list properties.styles?split(' ') as style>
            <link href="${url.resourcesPath}/${style}" rel="stylesheet" />
        </#list>
    </#if>
    <#if properties.scripts?has_content>
        <#list properties.scripts?split(' ') as script>
            <script src="${url.resourcesPath}/${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="importmap">
        {
            "imports": {
                "rfc4648": "${url.resourcesCommonPath}/vendor/rfc4648/rfc4648.js"
            }
        }
    </script>
    <#if scripts??>
        <#list scripts as script>
            <script src="${script}" type="text/javascript"></script>
        </#list>
    </#if>
    <script type="module">
        <#outputformat "JavaScript">
        import { startSessionPolling } from ${(url.resourcesPath + "/js/authChecker.js")?c};

        startSessionPolling(
            ${url.ssoLoginInOtherTabsUrl?c}
        );
        </#outputformat>
    </script>
    <#if authenticationSession??>
        <script type="module">
            <#outputformat "JavaScript">
            import { checkAuthSession } from ${(url.resourcesPath + "/js/authChecker.js")?c};

            checkAuthSession(
                ${authenticationSession.authSessionIdHash?c}
            );
            </#outputformat>
        </script>
    </#if>
</head>

<body class="${properties.kcBodyClass!} ${bodyClass}" data-page-id="login-${pageId}">
<main class="oid-page">
    <section class="oid-card<#if pageId == 'register'> oid-card--wide</#if>" aria-labelledby="kc-page-title">
        <header class="oid-card__header">
            <h1 id="kc-page-title" class="oid-card__title"><#nested "header"></h1>
            <@brandMark/>
            <#if auth?has_content && auth.showUsername() && !auth.showResetCredentials()>
                <#nested "show-username">
                <p id="kc-username" class="oid-attempted">
                    <span id="kc-attempted-username">${auth.attemptedUsername}</span>
                    <a id="reset-login" href="${url.loginRestartFlowUrl}">${msg("restartLoginTooltip")}</a>
                </p>
            </#if>
            <#if displayRequiredFields>
                <p class="oid-required-note"><span aria-hidden="true">*</span> ${msg("requiredFields")}</p>
            </#if>
        </header>

        <#-- Las acciones iniciadas por la aplicación no deben ver avisos sobre la acción pendiente. -->
        <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
            <div class="oid-alert oid-alert--${message.type}" <#if message.type = 'error' || message.type = 'warning'>role="alert"<#else>role="status"</#if>>
                <span class="oid-alert__text">${kcSanitize(message.summary)?no_esc}</span>
            </div>
        </#if>

        <#nested "form">

        <#if auth?has_content && auth.showTryAnotherWayLink()>
            <form id="kc-select-try-another-way-form" class="oid-another-way" action="${url.loginAction}" method="post">
                <input type="hidden" name="tryAnotherWay" value="on"/>
                <button type="submit" class="oid-link-button">${msg("doTryAnotherWay")}</button>
            </form>
        </#if>

        <#nested "socialProviders">

        <#if displayInfo>
            <div id="kc-info" class="oid-info">
                <#nested "info">
            </div>
        </#if>

        <#if realm.internationalizationEnabled && locale.supported?size gt 1>
            <nav class="oid-locale" aria-label="${msg("languages")}">
                <ul>
                    <#list locale.supported as l>
                        <li><a href="${l.url}" lang="${l.languageTag}"<#if l.languageTag == locale.currentLanguageTag> aria-current="true"</#if>>${l.label}</a></li>
                    </#list>
                </ul>
            </nav>
        </#if>

        <@loginFooter.content/>
    </section>
</main>

<script>
    /* Conmutador global de visibilidad de contraseñas (mejora progresiva). */
    (function () {
        var buttons = document.querySelectorAll("[data-oid-password-toggle]");
        Array.prototype.forEach.call(buttons, function (button) {
            var input = document.getElementById(button.getAttribute("aria-controls"));
            if (!input) { return; }
            var icon = button.querySelector("i");
            button.hidden = false;
            button.addEventListener("click", function () {
                var reveal = input.type === "password";
                input.type = reveal ? "text" : "password";
                button.setAttribute("aria-pressed", reveal ? "true" : "false");
                if (icon) { icon.className = reveal ? "oid-icon-eye-off" : "oid-icon-eye"; }
            });
        });

        /* Evita envíos duplicados sin perder el valor del botón pulsado. */
        var forms = document.querySelectorAll("form[data-oid-submit-once]");
        Array.prototype.forEach.call(forms, function (form) {
            form.addEventListener("submit", function () {
                var submit = form.querySelector("[type=submit]");
                if (submit) {
                    window.setTimeout(function () { submit.disabled = true; }, 0);
                }
            });
        });
        /* Al volver con el historial (bfcache) los botones deben quedar activos. */
        window.addEventListener("pageshow", function () {
            Array.prototype.forEach.call(document.querySelectorAll("form[data-oid-submit-once] [type=submit]"), function (submit) {
                submit.disabled = false;
            });
        });
    })();
</script>
</body>
</html>
</#macro>
