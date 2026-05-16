/**
 * @NApiVersion 2.0
 * @NModuleScope Public
 * @Name LMRY_Popup_LBRY.js
 */

define(["N/log", "N/url", "N/currentRecord"], function (nLog, url, currentRecord) {
    var POPUP_RECORD = "customrecord_lmry_popup";
    var fieldMapping = {
        subsidiary: "custrecord_lmry_popup_subsidiary",
        vendor: "custrecord_lmry_popup_vendor",
        customer: "custrecord_lmry_popup_customer"
    };
    function CreatePopUp(parameters) {
        this.parameters = parameters;
        this.popupField = null;
        this.popupDisplayField = null;
        this.popupInlineField = null;
    }

    CreatePopUp.prototype.createField = function () {
        var params = this.parameters;
        this.popupDisplayField = params.form.addField({
            id: params.id + '_display',
            type: 'TEXT',
            label: params.label,
            container: params.container
        });
        this.popupField = params.form.addField({
            id: params.id,
            type: 'TEXT',
            label: params.label
        });
        this.popupField.updateDisplayType({ displayType: 'NODISPLAY' });
        this.popupInlineField = params.form.addField({
            id: params.id + '_inline',
            label: params.label,
            type: 'INLINEHTML'
        });
        this.popupInlineField.defaultValue = this.generateInlineHtml();
    };

    CreatePopUp.prototype.generateInlineHtml = function () {
        var id = this.parameters.id;
        var onclick = this.onClickPopup();
        onclick = onclick.replace(/[\r\n]+/g, '');
        return '<script type=\'text/javascript\'>' +
            'window.addEventListener(\'load\', function() {' +
            'var displayField = document.getElementById(\'' + id + '_display\');' +
            'if (displayField.type == \'hidden\') return false;' +
            'var contenedorDiv = document.getElementById(\'' + id + '_display_fs\');' +
            'var idField = document.getElementById(\'' + id + '\');' +
            'var span = document.createElement(\'span\');' +
            'span.style.backgroundImage = \'url(/uirefresh/img/field/dropdown.png)\';' +
            'span.style.backgroundPosition = \'50% 50%\';' +
            'span.style.backgroundSize = \'cover\';' +
            'span.style.height = \'23px\';' +
            'span.style.width = \'23px\';' +
            'span.style.fontSize = \'0\';' +
            'span.style.verticalAlign = \'top\';' +
            'span.style.display = \'inline-block\';' +
            'span.style.border = \'none\';' +
            'span.style.position = \'absolute\';' +
            'span.style.top = \'auto\';' +
            'span.style.left = \'auto\';' +
            'span.style.right = \'1px\';' +
            'span.style.cursor = \'pointer\';' +
            'if (!displayField.disabled) span.setAttribute(\'onclick\', "' + onclick + '");' +
            'contenedorDiv.style.position = \'relative\';' +
            'displayField.style.paddingRight = \'26px\';' +
            'contenedorDiv.appendChild(span);' +
            'displayField.addEventListener(\'change\', function() {' +
            'if (!nlapiGetFieldValue(\'' + id + '_display\')) nlapiSetFieldValue(\'' + id + '\', \'\');' +
            '});' +
            '});' +
            '</script>';
    };

    CreatePopUp.prototype.onClickPopup = function () {
        var id = this.parameters.id;
        var urlPopUp = this.getUrlPopup();
        var source = fieldMapping[this.parameters.source];
        return 'NLPopupSelect_displayLoadingDiv(\'' + id + '\', false);' +
            ' document.getElementById(\'server_commands\').onload = function() {' +
            'setTarget = function(a, b) {' +
            'const contentWindow = document.getElementById(\'server_commands\').contentWindow;' +
            'const paramQ = contentWindow.getParam(\'q\');' +
            ' if (paramQ == \'' + source + '\') {' +
            'nlapiSetFieldValue(\'' + id + '_display\', a);' +
            'nlapiSetFieldValue(\'' + id + '\', b);' +
            'parent.NLPopupSelect_close(true);' +
            ' } else {' +
            'contentWindow.setTarget(a, b);' +
            '}' +
            '};' +
            'if (document.getElementById(\'server_commands\').contentWindow.getParam(\'q\') == \'' + source + '\') {' +
            'NLPopupSelect_removeLoadingMessage();' +
            'NLPopupSelect_open(\'' + id + '\', null);' +
            '}' +
            '};' +
            'document.getElementById(\'server_commands\').contentWindow.location.replace(\'' + urlPopUp + '\');';
    };      

    CreatePopUp.prototype.getUrlPopup = function () {
        var source = this.parameters.source;
        var filters = this.parameters.filters;
        var recordUrl = url.resolveRecord({ recordType: POPUP_RECORD });
        var urlPopUp = recordUrl + '&q=' + fieldMapping[source];
        for (var type in filters) {
            var filterField = filters[type];
            if (fieldMapping[type]) {
                urlPopUp = urlPopUp + '&si_' + fieldMapping[type] + '=\'+nlapiGetFieldValue(\'' + filterField + '\')+\'';
            }
        }
        urlPopUp = urlPopUp + '&l=T';
        return urlPopUp;
    };

    CreatePopUp.prototype.setValue = function (param) {
        this.popupField.defaultValue = param.value;
        this.popupDisplayField.defaultValue = param.text;
    };

    CreatePopUp.prototype.updateDisplayType = function (param) {
        this.popupDisplayField.updateDisplayType({ displayType: param.displayType || param });
    };

    CreatePopUp.prototype.updateMandatory = function (boolParam) {
        var status = Boolean(boolParam === true || boolParam === "T");
        this.popupField.isMandatory = status;
        this.popupDisplayField.isMandatory = status;
    };

    CreatePopUp.prototype.getField = function () {
        return this.popupField;
    };

    CreatePopUp.prototype.getDisplayField = function () {
        return this.popupDisplayField;
    };

    CreatePopUp.prototype.getInlineField = function () {
        return this.popupInlineField;
    };

    function getValue(param) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        return recordObj.getValue({ fieldId: fieldId });
    }

    function setValue(param, value) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        recordObj.setValue({ fieldId: fieldId, value: value });
        recordObj.setValue({ fieldId: fieldId + '_display', value: value });
    }

    function getText(param) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        return recordObj.getValue({ fieldId: fieldId + '_display' });
    }

    function clearFields(param) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        recordObj.setValue({ fieldId: fieldId, value: '' });
        recordObj.setValue({ fieldId: fieldId + '_display', value: '' });
    }

    function enableFieldMandatory(param) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        var popupField = recordObj.getField({ fieldId: fieldId });
        var popupDisplayField = recordObj.getField({ fieldId: fieldId + '_display' });

        if (popupField) popupField.isMandatory = true;
        if (popupDisplayField) popupDisplayField.isMandatory = true;
    }

    function disableFieldMandatory(param) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        var popupField = recordObj.getField({ fieldId: fieldId });
        var popupDisplayField = recordObj.getField({ fieldId: fieldId + '_display' });

        if (popupField) popupField.isMandatory = false;
        if (popupDisplayField) popupDisplayField.isMandatory = false;
    }

    function hideField(param) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        var popupDisplayField = recordObj.getField({ fieldId: fieldId + '_display' });

        if (popupDisplayField) popupDisplayField.isDisplay = false;
    }

    function showField(param) {
        var recordObj = currentRecord.get();
        var fieldId = param && param.fieldId ? param.fieldId : param;
        var popupDisplayField = recordObj.getField({ fieldId: fieldId + '_display' });

        if (popupDisplayField) popupDisplayField.isDisplay = true;
    }

    return {
        CreatePopUp: CreatePopUp,
        getValue: getValue,
        setValue: setValue,
        getText: getText,
        clearFields: clearFields,
        enableFieldMandatory: enableFieldMandatory,
        disableFieldMandatory: disableFieldMandatory,
        hideField: hideField,
        showField: showField
    };
});