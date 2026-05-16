/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
||   This script for Tools for Report                           ||
||                                                              ||
||  File Name: LMRY_New_LatamTax_Sales_CLNT.js                  ||
||                                                              ||
||  Version Date         Author        Remarks                  ||
||  2.0     Oct 30 2025  J. Guembes    Use Script 2.0           ||
 \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.0
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define(['N/search', 'N/runtime', '../Latam_Library/LMRY_libSendingEmailsLBRY_V2.0', 'N/currentRecord', 'N/record', 'N/url', 'N/format',
    'N/currency', 'N/query', '../Latam_Library/LMRY_CustomFieldData_LBRY_V2.0', '../Latam_Library/LMRY_Log_LBRY_V2.0', '../Latam_Library/LMRY_Popup_LBRY'],

    function (search, runtime, library, currentRecord, record, url, format, currency, query, libCustomField, libLog, Lib_Popup) {

        var LMRY_script = 'LMRY_New_LatamTax_Sales_CLNT.js';
        var jsonPeriod = {};
        var jsonSetupTax = {};
        var licensesBySubsidiary = {};

        //VISIBLE
        var enab_dep = runtime.isFeatureInEffect({ feature: "DEPARTMENTS" });
        var enab_loc = runtime.isFeatureInEffect({ feature: "LOCATIONS" });
        var enab_clas = runtime.isFeatureInEffect({ feature: "CLASSES" });

        var subsi_OW = runtime.isFeatureInEffect({ feature: "SUBSIDIARIES" });

        //MANDATORY
        var pref_dep = runtime.getCurrentUser().getPreference({ name: "DEPTMANDATORY" });
        var pref_loc = runtime.getCurrentUser().getPreference({ name: "LOCMANDATORY" });
        var pref_clas = runtime.getCurrentUser().getPreference({ name: "CLASSMANDATORY" });

        //MULTIBOOKING
        var featureMB = runtime.isFeatureInEffect({ feature: "MULTIBOOK" });
        var flagCCyNt = false;
        var flagAcumulado = false;

        var LANGUAGE = runtime.getCurrentScript().getParameter({ name: 'LANGUAGE' });
        LANGUAGE = LANGUAGE.substring(0, 2);

        //Mensajes de alerta
        switch (LANGUAGE) {
      case 'es':
        var Mensaje1 = 'Campo "Subsidiaria" obligatorio';
        var Mensaje2 = 'Campo "Check #" obligatorio';
        var Mensaje3 = 'Campo "Tipo de Cambio" obligatorio';
        var Mensaje4 = 'Campo "Cuenta A/R" obligatorio';
        var Mensaje5 = 'Campo "Cuenta Bancaria" obligatorio';
        var Mensaje6 = 'Campo "Periodo Contable" obligatorio';
        var Mensaje7 = 'Campo "Cliente" obligatorio';
        var Mensaje8 = 'Campo "Moneda" obligatorio';
        var Mensaje9 = 'Campo "Departamento" obligatorio';
        var Mensaje10 = 'Campo "Clase" obligatorio';
        var Mensaje11 = 'Campo "Ubicación" obligatorio';
        var Mensaje12 = 'Campo "LATAM - Método de Pago" obligatorio';
        var Mensaje13 = 'Campo "Fecha" obligatorio';
        var Mensaje14 = 'El campo "Cuenta Bancaria" no pertenece a la moneda escogida';
        var Mensaje15 = 'Debe tener configurado un registro en el record "LatamReady - Setup Tax Subsidiary" para poder continuar';
        var Mensaje16 = ' Debe ingresar un importe mayor a 0';
        // var Mensaje17 = ' El importe ingresado es mayor a ';
        var Mensaje18 = 'Debe ingresar al menos una transacción por pagar';
        var Mensaje19 = "No hay transacciones por pagar, no se puede continuar con el proceso";
        var Mensaje20 = 'Transacción: ';
        var Mensaje21 = 'Este cliente no cuenta con Clases Contributivas, y tampoco hay configurado Impuesto Nacional. No se generaran retenciones';
        var Mensaje22 = 'Hay un pago posterior a la fecha ingresada y hay national tax configurado o clase contributiva para acumular mensualmente, no se puede continuar';
        var Mensaje23 = 'Debe tener un libro con la moneda configurada en el record LatamReady - Setup Tax Subsidiary para poder continuar';
        var Mensaje24 = 'Búsqueda de Clientes';
        var Mensaje25 = "Buscar";
        break;

      case 'pt':
        var Mensaje1 = 'Campo "Subsidiária" obrigatório';
        var Mensaje2 = 'Campo "Check #" obrigatório';
        var Mensaje3 = 'Campo "Taxa de Câmbio" obrigatório';
        var Mensaje4 = 'Campo "Conta A/R" obrigatório';
        var Mensaje5 = 'Campo "Conta Bancária" obrigatório';
        var Mensaje6 = 'Campo "Período Contábil" obrigatório';
        var Mensaje7 = 'Campo "Cliente" obrigatório';
        var Mensaje8 = 'Campo "Moeda" obrigatório';
        var Mensaje9 = 'Campo "Departamento" obrigatório';
        var Mensaje10 = 'Campo "Classe" obrigatório';
        var Mensaje11 = 'Campo "Localização" obrigatório';
        var Mensaje12 = 'Campo "LATAM - Forma de Pagamento" Obligatorio';
        var Mensaje13 = 'Campo "Data" obrigatório';
        var Mensaje14 = 'O campo "Conta Bancária" não pertence à moeda escolhida';
        var Mensaje15 = 'Você deve ter configurado um registro no registro "LatamReady - Setup Tax Subsidiary" para continuar';
        var Mensaje16 = ' Você deve inserir um valor maior que 0';
        // var Mensaje17 = ' O valor inserido é maior que ';
        var Mensaje18 = 'Você deve inserir pelo menos uma transação para pagar';
        var Mensaje19 = "Não há transações a pagar, o processo não pode ser continuado";
        var Mensaje20 = 'Transação: ';
        var Mensaje21 = 'Este cliente não tem classes de impostos e também não há impostos nacionais configurados. Nenhuma retenção será gerada';
        var Mensaje22 = 'Há um pagamento após a data inserida e há um imposto nacional ou classe de imposto configurada para acumular mensalmente, você não pode continuar';
        var Mensaje23 = 'Você deve ter um livro com a moeda configurada no registro LatamReady - Setup Tax Subsidiary para continuar';
        var Mensaje24 = 'Pesquisa de Clientes';
        var Mensaje25 = "Pesquisar";
        break;

      default:
        var Mensaje1 = 'Mandatory "Subsidiary" field';
        var Mensaje2 = 'Mandatory "Check #" field';
        var Mensaje3 = 'Mandatory "Exchange Rate" field';
        var Mensaje4 = 'Mandatory "A/R Account" field';
        var Mensaje5 = 'Mandatory "Bank Account" field';
        var Mensaje6 = 'Mandatory "Accounting Period" field';
        var Mensaje7 = 'Mandatory "Customer" field';
        var Mensaje8 = 'Mandatory "Currency" field';
        var Mensaje9 = 'Mandatory "Department" field';
        var Mensaje10 = 'Mandatory "Class" field';
        var Mensaje11 = 'Mandatory "Location" field';
        var Mensaje12 = 'Mandatory "LATAM - Payment Method" field';
        var Mensaje13 = 'Mandatory "Date" field';
        var Mensaje14 = 'The Bank Account field does not belong to the chosen currency';
        var Mensaje15 = 'You must have configured a record in the "LatamReady - Setup Tax Subsidiary" record in order to continue';
        var Mensaje16 = ' You must enter an amount greater than 0';
        // var Mensaje17 = ' The amount entered is greater than ';
        var Mensaje18 = 'You must enter at least one transaction to pay';
        var Mensaje19 = "There are no transactions to pay, the process cannot be continued";
        var Mensaje20 = 'Transaction: ';
        var Mensaje21 = 'This customer does not have Contributory Class, and there are no National Taxes configured either. No withholdings will be generated';
        var Mensaje22 = 'There is a payment after the date entered and there is a configured national tax or contributory class to accumulate monthly, you can not continue';
        var Mensaje23 = 'You must have a book with the currency configured in the LatamReady - Setup Tax Subsidiary record in order to continue';
        var Mensaje24 = 'Customer Search';
        var Mensaje25 = "Search";
    }

        function pageInit(scriptContext) {

            try {

                var objRecord = scriptContext.currentRecord;

                licensesBySubsidiary = library.getAllLicenses();

                if (!objRecord.getValue('custpage_id_date') && !objRecord.getValue('custpage_id_hidden')) {

                    pushAccountingPeriod(objRecord);

                    objRecord.setValue({ fieldId: 'custpage_id_date', value: new Date() });

                    validarMethod(objRecord);

                }
                // =============
                var lineCount = objRecord.getLineCount({ sublistId: 'custpage_id_sublist' });
                for (var i = 0; i < lineCount; i++) {
                    var isApplied = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_check', line: i });
                    
                    var subPayFieldAR = objRecord.getSublistField({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay_argentina', line: i });
                    var subPayFieldUSD = objRecord.getSublistField({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay', line: i });
                    
                    if (subPayFieldUSD) subPayFieldUSD.isDisabled = true;
                    
                    if (subPayFieldAR) {
                        subPayFieldAR.isDisabled = !isApplied;
                    }
                }

            } catch (err) {
                console.error(err);
                library.sendemail('[pageInit] ' + err, LMRY_script);
                libLog.doLog({ title: "[ pageInit ]", message: err, relatedScript: LMRY_script });
                // alert("[ pageInit ]\n" + JSON.stringify({ name: err.name, message: err.message }));
            }


        }

        function pushAccountingPeriod(objRecord) {
            var periodObj = new Array;
            var fPeriod = objRecord.getField('custpage_id_period');

            fPeriod.removeSelectOption({ value: null });
            fPeriod.insertSelectOption({ value: 0, text: ' ' });

            var searchPeriod = search.load({ id: 'customsearch_lmry_open_accounting_period' });
            var resultPeriod = searchPeriod.run().getRange({ start: 0, end: 1000 });

            if (resultPeriod != null && resultPeriod.length > 0) {
                var columnsPeriod = resultPeriod[0].columns;
                for (var i = 0; i < resultPeriod.length; i++) {
                    var idPeriod = resultPeriod[i].getValue(columnsPeriod[0]);
                    var namePeriod = resultPeriod[i].getValue(columnsPeriod[1]);
                    var startPeriod = resultPeriod[i].getValue(columnsPeriod[2]);
                    startPeriod = format.parse({ value: startPeriod, type: format.Type.DATE });
                    var endPeriod = resultPeriod[i].getValue(columnsPeriod[3]);
                    endPeriod = format.parse({ value: endPeriod, type: format.Type.DATE });
                    if (!jsonPeriod[idPeriod]) jsonPeriod[idPeriod] = { name: namePeriod, startPeriod: startPeriod, endPeriod: endPeriod };
                    if (periodObj.indexOf(idPeriod) == -1) {
                        periodObj.push(idPeriod);
                        fPeriod.insertSelectOption({ value: idPeriod, text: namePeriod });
                    }
                }
            }
        }

        function validarMethod(objRecord) {

            var fMethod = objRecord.getField('custpage_id_method');

            fMethod.removeSelectOption({ value: null });
            fMethod.insertSelectOption({ value: 0, text: ' ' });

            var searchMethod = search.create({
                type: 'customrecord_lmry_paymentmethod', columns: ['internalid', 'name'],
                filters: [{ name: 'isinactive', operator: 'is', values: 'F' }, { name: 'custrecord_lmry_country_pm', operator: 'anyof', values: 11 }]
            });

            var resultMethod = searchMethod.run().getRange({ start: 0, end: 1000 });

            if (resultMethod != null && resultMethod.length > 0) {
                for (var i = 0; i < resultMethod.length; i++) {
                    var idMethod = resultMethod[i].getValue('internalid');
                    var nameMethod = resultMethod[i].getValue('name');

                    fMethod.insertSelectOption({ value: idMethod, text: nameMethod });

                }
            }

        }

        function fieldChanged(scriptContext) {

            try {

                var objRecord = scriptContext.currentRecord;

                // Validamos que estemos en la sublista de facturas
                if (scriptContext.sublistId == 'custpage_id_sublist') {
                    var i = scriptContext.line;

                    // ===============================================================
                    // CASO A: CLICK EN EL CHECKBOX "APPLY" (Seleccionar Factura)
                    // ===============================================================
                    if (scriptContext.fieldId == 'custpage_id_check') {

                        var selcApp = objRecord.getCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_check' });
                        var amtDue = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_due', line: i });

                        var exchRate = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_exch', line: i });
                        
                        // Referencias a los campos de pago (para bloquear/desbloquear)
                        var subPayFieldUSD = objRecord.getSublistField({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay', line: i });
                        var subPayFieldAR = objRecord.getSublistField({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay_argentina', line: i });

                        if (selcApp) {
                            // LLenamos Payment USD
                            objRecord.setCurrentSublistValue({ 
                                sublistId: 'custpage_id_sublist', 
                                fieldId: 'custpage_id_pay', 
                                value: parseFloat(amtDue || 0),
                                ignoreFieldChange: true 
                            });

                            if (subPayFieldAR) {
                                // CALCULAMOS Y LLENAMOS LOS CAMPOS EN PESOS (ARS)
                                setArsValueFromUsd(objRecord, 'custpage_id_sublist', 'custpage_id_total', 'custpage_id_total_argentina', exchRate, i);
                                setArsValueFromUsd(objRecord, 'custpage_id_sublist', 'custpage_id_due', 'custpage_id_due_argentina', exchRate, i);
                                setArsValueFromUsd(objRecord, 'custpage_id_sublist', 'custpage_id_pay', 'custpage_id_pay_argentina', exchRate);

                                subPayFieldAR.isDisabled = false;
                                if (subPayFieldUSD) subPayFieldUSD.isDisabled = true;  // USD se bloquea (esclavo)
                            } else {
                                // ERROR MIO - reemplazar "subPayFieldAR" con "subPayFieldUSD"
                                if (subPayFieldUSD) subPayFieldUSD.isDisabled = false; // ARS se habilita (maestro)
                            }
                        } else {
                            objRecord.setCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay', value: '' });
                            // objRecord.setCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_total_argentina', value: '' });
                            // objRecord.setCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_due_argentina', value: '' });
                            
                            if (subPayFieldAR) {
                                objRecord.setCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay_argentina', value: '' });
                                subPayFieldAR.isDisabled = true;
                            }
                            if (subPayFieldUSD) subPayFieldUSD.isDisabled = true;
                        }
                    }

                    // =============================================================================
                    // ~ C1352 ~ CASO B: EDICIÓN MANUAL DEL CAMPO ARS (Lógica Inversa: ARS -> USD)
                    // =============================================================================
                    if (scriptContext.fieldId === 'custpage_id_pay_argentina') {

                        // Obtenemos el valor ingresado en Pesos
                        var valARS = objRecord.getCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay_argentina' });
                        var exchRate = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_exch', line: i });

                        var numARS = parseFloat(valARS || 0);
                        var numRate = parseFloat(exchRate || 0);

                        if (valARS && exchRate && parseFloat(exchRate) > 0) {
                            var valUSD = (parseFloat(valARS) / parseFloat(exchRate)).toFixed(2);
                            objRecord.setCurrentSublistValue({
                                sublistId: 'custpage_id_sublist',
                                fieldId: 'custpage_id_pay',
                                value: valUSD,
                                ignoreFieldChange: true
                            });
                        }
                    }
                }

            } catch (err) {
                console.error(err);
                library.sendemail('[fieldChanged] ' + err, LMRY_script);
                libLog.doLog({ title: "[ fieldChanged ]", message: err, relatedScript: LMRY_script });
                alert("[ fieldChanged ]\n" + JSON.stringify({ name: err.name, message: err.message }));
            }

        }

        // =========================================================================
        // NUEVA FUNCIÓN: VALIDATE LINE
        // Esta función atrapa el valor VISUAL actual antes de que se confirme la línea
        // =========================================================================
        function validateLine(scriptContext) {
            try {
                var objRecord = scriptContext.currentRecord;

                if (scriptContext.sublistId === 'custpage_id_sublist') {
                    
                    var isChecked = objRecord.getCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_check' });

                    if (isChecked) {
                        // Leemos los valores ACTUALES (Visuales)
                        var currentPay = parseFloat(objRecord.getCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay' }) || 0);
                        var currentTotal = parseFloat(objRecord.getCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_total' }) || 0);
                        var tranId = objRecord.getCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_int' });

                        console.log('ValidateLine -> Pay: ' + currentPay + ' | Total: ' + currentTotal);

                        // Validación: Payment > Total
                        // Usamos Math.abs y una pequeña tolerancia para decimales
                        if (Math.abs(currentPay) > (Math.abs(currentTotal) + 0.001)) {
                            alert('La transacción [ ' + tranId + ' ] cuenta con un payment (' + currentPay + ') mayor al monto total (' + currentTotal + ').\n\nPor favor corrija el monto antes de continuar.');
                            return false; // Bloquea la acción de guardar o agregar línea
                        }
                    }
                }
                return true;
            } catch (e) {
                console.error('Error en validateLine', e);
                return true; // En caso de error técnico, permitimos pasar para no bloquear al usuario por bugs
            }
        }

        function validateField(scriptContext) {
            try {

                var objRecord = scriptContext.currentRecord;

                if (scriptContext.fieldId == 'custpage_id_subsi') {
                    Lib_Popup.setValue("custpage_id_customer", "");
                    validarArAccount(objRecord);
                    validarBankAccount(objRecord);
                    validarExchangeRate(objRecord);
                    if (enab_dep) { validarDepartment(objRecord); }
                    if (enab_clas) { validarClass(objRecord); }
                    if (enab_loc) { validarLocation(objRecord); }
                }

                if (scriptContext.fieldId == 'custpage_id_customer') {
                    validarCurrency(objRecord);
                    validarExchangeRate(objRecord);
                    validarCcyNt(objRecord);
                }

                if (scriptContext.fieldId == 'custpage_id_currency') {
                    validarExchangeRate(objRecord);
                    validarBankAccount(objRecord);
                }

                if (scriptContext.fieldId == 'custpage_id_undep') {
                    validarBankAccount(objRecord);
                }

                if (scriptContext.fieldId == 'custpage_id_date') {
                    validarAccountingPeriod(objRecord);
                }


            } catch (err) {
                console.error(err);
                library.sendemail('[validateField] ' + err, LMRY_script);
                libLog.doLog({ title: "[ validateField ]", message: err, relatedScript: LMRY_script });
                alert("[ validateField ]\n" + JSON.stringify({ name: err.name, message: err.message }));
            }

            return true;
        }

        function validarArAccount(objRecord) {

            var subsidiaria = 1
            if (subsi_OW == true || subsi_OW == "T") {
                subsidiaria = objRecord.getValue({ fieldId: 'custpage_id_subsi' });
            }
            var fArAccount = objRecord.getField({ fieldId: 'custpage_id_aracc' });

            fArAccount.removeSelectOption({ value: null });
            fArAccount.insertSelectOption({ value: 0, text: ' ' });

            if (!Number(subsidiaria)) {
                return true;
            }

            var searchArAccount = search.load({ id: 'customsearch_lmry_wht_account_receivable' });
            if (subsi_OW == true || subsi_OW == "T") {
                searchArAccount.filters.push(search.createFilter({ name: 'subsidiary', operator: 'anyof', values: subsidiaria }));
            }

            var resultArAccount = searchArAccount.run().getRange({ start: 0, end: 1000 });

            if (resultArAccount != null && resultArAccount.length > 0) {
                var columnasAr = resultArAccount[0].columns;
                for (var i = 0; i < resultArAccount.length; i++) {
                    var idAccount = resultArAccount[i].getValue(columnasAr[0]);
                    var nameAccount = resultArAccount[i].getValue(columnasAr[1]);

                    if (nameAccount) {
                        fArAccount.insertSelectOption({ value: idAccount, text: nameAccount });
                    }

                }
            }

        }

        function validarCurrency(recordObj) {
            var currencyField = recordObj.getField({ fieldId: "custpage_id_currency" });
            if (currencyField) {
                currencyField.removeSelectOption({ value: null });
                currencyField.insertSelectOption({ value: 0, text: "&nbsp;" });
                var customer = recordObj.getValue({ fieldId: "custpage_id_customer" }) || "";
                customer = Number(customer);
                if (customer) {
                    var customerQuery = query.create({
                        type: query.Type.CUSTOMER
                    });

                    /* Joins */
                    var currencyJoin = customerQuery.autoJoin({
                        fieldId: 'currencylist'
                    });

                    /* Conditions */
                    customerQuery.condition =
                        customerQuery.createCondition({
                            fieldId: 'id',
                            operator: query.Operator.EQUAL,
                            values: [customer]
                        });

                    /* Columns */
                    customerQuery.columns = [
                        customerQuery.createColumn({
                            fieldId: 'companyname'
                        }),
                        customerQuery.createColumn({
                            fieldId: 'currency',
                            alias: 'primaryCurrencyId'
                        }),
                        customerQuery.createColumn({
                            fieldId: 'currency',
                            alias: 'primaryCurrencyText',
                            context: query.FieldContext.DISPLAY
                        }),
                        currencyJoin.createColumn({
                            fieldId: 'currency',
                            alias: 'secCurrency'
                        }),
                        currencyJoin.createColumn({
                            fieldId: 'currency',
                            alias: 'secCurrencyText',
                            context: query.FieldContext.DISPLAY
                        })
                    ];

                    var results = customerQuery.run().asMappedResults();
                    if (results && results.length) {
                        var currencies = {}
                        currencies[results[0].primaryCurrencyId] = results[0].primaryCurrencyText;
                        for (var i = 0; i < results.length; i++) {
                            var id = results[i].secCurrency;
                            id = String(id);
                            if (!currencies.hasOwnProperty(id)) {
                                currencies[id] = results[i].secCurrencyText;
                            }
                        }
                        console.log(currencies);
                        for (var id in currencies) {
                            currencyField.insertSelectOption({ value: id, text: currencies[id] });
                        }
                    }
                }
            }
        }

        function validarBankAccount(objRecord) {

            var undepFounds = objRecord.getValue('custpage_id_undep');
            var fBankAccount = objRecord.getField('custpage_id_bank');
            var subsidiaria = 1;
            if (subsi_OW == true || subsi_OW == "T") {
                subsidiaria = objRecord.getValue('custpage_id_subsi');
            }

            if (undepFounds == 'T' || !Number(subsidiaria) || !undepFounds) {
                fBankAccount.isDisabled = true;

                fBankAccount.removeSelectOption({ value: null });
                fBankAccount.insertSelectOption({ value: 0, text: ' ' });

            } else {

                fBankAccount.removeSelectOption({ value: null });
                fBankAccount.insertSelectOption({ value: 0, text: '&nbsp;' });

                fBankAccount.isDisabled = false;

                var currencyId = objRecord.getValue({ fieldId: "custpage_id_currency" }) || "";
                if (currencyId) {
                    var currencies = [currencyId];
                    var subsidiary = "";
                    if (subsi_OW == true || subsi_OW == "T") {
                        subsidiary = objRecord.getValue({ fieldId: "custpage_id_subsi" }) || "";
                        if (Number(subsidiary)) {
                            var subsidiaryCurrency = search.lookupFields({
                                type: "subsidiary",
                                id: subsidiary,
                                columns: ["currency"]
                            }).currency || "";

                            if (subsidiaryCurrency && subsidiaryCurrency.length) {
                                subsidiaryCurrency = subsidiaryCurrency[0].value;
                            }

                            if (subsidiaryCurrency && (Number(currencyId) != Number(subsidiaryCurrency))) {
                                currencies.push(subsidiaryCurrency);
                            }
                        }
                    }

                    var accountQuery = query.create({
                        type: "account",
                    });

                    var globalConditions = [];

                    var inactiveCondition = accountQuery.createCondition({ fieldId: 'isinactive', operator: query.Operator.IS, values: [false] });
                    globalConditions.push(inactiveCondition);

                    if (subsi_OW == true || subsi_OW == "T") {
                        globalConditions.push(accountQuery.createCondition({
                            fieldId: "subsidiary",
                            operator: query.Operator.INCLUDE_ANY,
                            values: [subsidiary]
                        }));
                    }

                    var currencyCondition = accountQuery.createCondition({ fieldId: 'currency', operator: query.Operator.ANY_OF, values: currencies });
                    var bankType = accountQuery.createCondition({ fieldId: 'accttype', operator: query.Operator.ANY_OF, values: ['Bank'] });
                    var bankConditions = accountQuery.and(currencyCondition, bankType);

                    var assetType = accountQuery.createCondition({ fieldId: 'accttype', operator: query.Operator.ANY_OF, values: ['OthCurrAsset'] });

                    var typeConditions = accountQuery.or(assetType, bankConditions);

                    globalConditions.push(typeConditions);

                    accountQuery.condition = accountQuery.and(globalConditions);
                    accountQuery.columns = [
                        accountQuery.createColumn({
                            fieldId: "id",
                        }),
                        accountQuery.createColumn({
                            fieldId: "displaynamewithhierarchy",
                            alias: "name"
                        })
                    ];

                    var results = accountQuery.run().asMappedResults();
                    for (var i = 0; i < results.length; i++) {
                        var id = results[i]["id"];
                        var name = results[i]["name"];
                        if (id) {
                            fBankAccount.insertSelectOption({ value: id, text: name });
                        }
                    }
                }
            }
        }

        function validarAccountingPeriod(objRecord) {

            var date = objRecord.getValue({ fieldId: 'custpage_id_date' });
            var fPeriod = objRecord.getField({ fieldId: 'custpage_id_period' });

            objRecord.setValue({ fieldId: 'custpage_id_period', value: 0 });

            if (!Number(date)) {
                return true;
            }

            date = format.parse({ value: date, type: format.Type.DATE });

            for (var i in jsonPeriod) {
                if (date >= jsonPeriod[i]['startPeriod'] && date <= jsonPeriod[i]['endPeriod']) {
                    objRecord.setValue({ fieldId: 'custpage_id_period', value: i });
                    break;
                }
            }

        }

        function validarExchangeRate(objRecord) {

            var subsidiaria = 1;
            if (subsi_OW == true || subsi_OW == "T") {
                subsidiaria = objRecord.getValue({ fieldId: 'custpage_id_subsi' });
            }
            var curr = objRecord.getValue({ fieldId: 'custpage_id_currency' });
            var customer = objRecord.getValue({ fieldId: 'custpage_id_customer' });
            var date = objRecord.getValue({ fieldId: 'custpage_id_date' });
            var fExchange = objRecord.getField({ fieldId: 'custpage_id_exchange' });

            if (!Number(subsidiaria) || !Number(curr) || !Number(customer)) {
                objRecord.setValue('custpage_id_exchange', '');
                fExchange.isDisabled = false;
                return true;
            }

            if (subsi_OW == true || subsi_OW == "T") {
                var currencySub = search.lookupFields({ type: 'subsidiary', id: subsidiaria, columns: ['currency'] });
                currencySub = currencySub.currency[0].value;

                if (currencySub == curr) {
                    objRecord.setValue('custpage_id_exchange', 1);
                    fExchange.isDisabled = true;
                } else {

                    var isocodeSub = search.lookupFields({ type: 'currency', id: currencySub, columns: ['symbol'] });
                    isocodeSub = isocodeSub.symbol;
                    var isocodeCurr = search.lookupFields({ type: 'currency', id: curr, columns: ['symbol'] });
                    isocodeCurr = isocodeCurr.symbol;

                    if (Number(date)) {
                        var rate = currency.exchangeRate({ source: isocodeCurr, target: isocodeSub, date: date });
                        objRecord.setValue({ fieldId: 'custpage_id_exchange', value: rate });
                        fExchange.isDisabled = false;
                    }
                }
            } else {
                objRecord.setValue('custpage_id_exchange', 1);
                fExchange.isDisabled = true;
            }
        }

        function validarCcyNt(objRecord) {
            var customer = objRecord.getValue({ fieldId: 'custpage_id_customer' });
            var fecha = objRecord.getValue({ fieldId: 'custpage_id_date' });
            var subsidiaria = 1;
            if (subsi_OW == true || subsi_OW == "T") {
                subsidiaria = objRecord.getValue({ fieldId: 'custpage_id_subsi' });
            }

            if (!Number(customer) || !Number(fecha) || !Number(subsidiaria)) {
                return true;
            }

            fecha = format.format({ value: fecha, type: format.Type.DATE });

            var hasCC = false, hasNt = false;

            var ccQuery = query.create({
                type: "customrecord_lmry_ar_contrib_class"
            });

            var ccConditions = [
                ccQuery.createCondition({
                    fieldId: "custrecord_lmry_ar_ccl_entity",
                    operator: query.Operator.ANY_OF,
                    values: [customer]
                }),
                ccQuery.createCondition({
                    fieldId: "isinactive",
                    operator: query.Operator.IS,
                    values: [false]
                }),
                ccQuery.createCondition({
                    fieldId: "custrecord_lmry_ar_ccl_fechdesd",
                    operator: query.Operator.ON_OR_BEFORE,
                    values: [fecha]
                }),
                ccQuery.createCondition({
                    fieldId: "custrecord_lmry_ar_ccl_fechhast",
                    operator: query.Operator.ON_OR_AFTER,
                    values: [fecha]
                }),
                ccQuery.createCondition({
                    fieldId: "custrecord_lmry_ccl_taxtype",
                    operator: query.Operator.ANY_OF,
                    values: ["1"] //Retencion
                }),
                ccQuery.createCondition({
                    fieldId: "custrecord_lmry_ccl_gen_transaction",
                    operator: query.Operator.ANY_OF,
                    values: ["6"]
                }),
                ccQuery.createCondition({
                    fieldId: "custrecord_lmry_ccl_transactiontypes",
                    operator: query.Operator.INCLUDE_ANY,
                    values: ["1"]
                })
            ];

            if (subsi_OW == true || subsi_OW == "T") {
                ccConditions.push(ccQuery.createCondition({
                    fieldId: "custrecord_lmry_ar_ccl_subsidiary",
                    operator: query.Operator.ANY_OF,
                    values: [subsidiaria]
                }))
            }

            ccQuery.condition = ccQuery.and(ccConditions);
            ccQuery.columns = [
                ccQuery.createColumn({
                    fieldId: "id",
                }),
                ccQuery.createColumn({
                    fieldId: "custrecord_lmry_ccl_montaccum",
                    alias: "isAccumulated"
                })
            ];

            ccQuery.run().iterator().each(function (result) {
                var isAccumulated = result.value.asMap().isAccumulated;
                hasCC = true;
                if (isAccumulated == "T" || isAccumulated == true) {
                    flagAcumulado = true;
                    return false;
                }
                return true;
            });

            var ntQuery = query.create({
                type: "customrecord_lmry_national_taxes"
            });

            var ntConditions = [
                ntQuery.createCondition({
                    fieldId: "isinactive",
                    operator: query.Operator.IS,
                    values: [false]
                }),
                ntQuery.createCondition({
                    fieldId: "custrecord_lmry_ntax_datefrom",
                    operator: query.Operator.ON_OR_BEFORE,
                    values: [fecha]
                }),
                ntQuery.createCondition({
                    fieldId: "custrecord_lmry_ntax_dateto",
                    operator: query.Operator.ON_OR_AFTER,
                    values: [fecha]
                }),
                ntQuery.createCondition({
                    fieldId: "custrecord_lmry_ntax_taxtype",
                    operator: query.Operator.ANY_OF,
                    values: ["1"]//Retencion
                }),
                ntQuery.createCondition({
                    fieldId: "custrecord_lmry_ntax_gen_transaction",
                    operator: query.Operator.ANY_OF,
                    values: ["6"]
                }),
                ntQuery.createCondition({
                    fieldId: "custrecord_lmry_ntax_transactiontypes",
                    operator: query.Operator.INCLUDE_ANY,
                    values: ["1"]
                })
            ];

            if (subsi_OW == true || subsi_OW == "T") {
                ntConditions.push(ntQuery.createCondition({
                    fieldId: "custrecord_lmry_ntax_subsidiary",
                    operator: query.Operator.ANY_OF,
                    values: [subsidiaria]
                }));
            }

            ntQuery.condition = ntQuery.and(ntConditions);

            ntQuery.columns = [
                ntQuery.createColumn({
                    fieldId: "id"
                }),
                ntQuery.createColumn({
                    fieldId: "custrecord_lmry_ntax_montaccum",
                    alias: "isAccumulated"
                })
            ];

            ntQuery.run().iterator().each(function (result) {
                hasNt = true;
                var isAccumulated = result.value.asMap().isAccumulated;
                if (isAccumulated == true || isAccumulated == "T") {
                    flagAcumulado = true;
                    return false;
                }
                return true;
            });

            if (!hasCC && !hasNt) {
                flagCCyNt = true;
                alert(Mensaje21);
            }
        }

        function validarDepartment(objRecord) {

            var subsidiaria = 1;
            if (subsi_OW == true || subsi_OW == "T") {
                subsidiaria = objRecord.getValue({ fieldId: 'custpage_id_subsi' });
            }
            var fDepartment = objRecord.getField({ fieldId: 'custpage_id_depart' });

            fDepartment.removeSelectOption({ value: null });
            fDepartment.insertSelectOption({ value: 0, text: ' ' });

            if (!Number(subsidiaria)) {
                return true;
            }

            var filters = [{ name: 'isinactive', operator: 'is', values: 'F' }];
            if (subsi_OW == true || subsi_OW == "T") {
                filters.push({ name: 'subsidiary', operator: 'anyof', values: subsidiaria });
            }

            var searchDepartment = search.create({
                type: 'department', columns: ['internalid', 'name'],
                filters: filters
            });

            var resultDepartment = searchDepartment.run().getRange({ start: 0, end: 100 });

            if (resultDepartment != null && resultDepartment.length > 0) {
                for (var i = 0; i < resultDepartment.length; i++) {
                    var idDepartment = resultDepartment[i].getValue('internalid');
                    var nameDepartment = resultDepartment[i].getValue('name');
                    fDepartment.insertSelectOption({ value: idDepartment, text: nameDepartment });
                }
            }

        }

        function validarClass(objRecord) {

            var subsidiaria = 1;
            if (subsi_OW == true || subsi_OW == "T") {
                subsidiaria = objRecord.getValue({ fieldId: 'custpage_id_subsi' });
            }
            var fClass = objRecord.getField({ fieldId: 'custpage_id_class' });

            fClass.removeSelectOption({ value: null });
            fClass.insertSelectOption({ value: 0, text: '&nbsp;' });

            if (!Number(subsidiaria)) {
                return true;
            }

            var filters = [{ name: 'isinactive', operator: 'is', values: 'F' }];
            if (subsi_OW == true || subsi_OW == "T") {
                filters.push({ name: 'subsidiary', operator: 'anyof', values: subsidiaria });
            }

            var searchClass = search.create({
                type: 'classification', columns: ['internalid', 'name'],
                filters: filters
            });

            var resultClass = searchClass.run().getRange({ start: 0, end: 100 });

            if (resultClass != null && resultClass.length > 0) {
                for (var i = 0; i < resultClass.length; i++) {
                    var idClass = resultClass[i].getValue('internalid');
                    var nameClass = resultClass[i].getValue('name');
                    fClass.insertSelectOption({ value: idClass, text: nameClass });
                }
            }

        }

        function validarLocation(objRecord) {

            var subsidiaria = 1;
            if (subsi_OW == true || subsi_OW == "T") {
                subsidiaria = objRecord.getValue({ fieldId: 'custpage_id_subsi' });
            }
            var fLocation = objRecord.getField({ fieldId: 'custpage_id_location' });

            fLocation.removeSelectOption({ value: null });
            fLocation.insertSelectOption({ value: 0, text: ' ' });

            if (!Number(subsidiaria)) {
                return true;
            }

            var filters = [{ name: 'isinactive', operator: 'is', values: 'F' }];
            if (subsi_OW == true || subsi_OW == "T") {
                filters.push({ name: 'subsidiary', operator: 'anyof', values: subsidiaria });
            }


            var searchLocation = search.create({
                type: 'location', columns: ['internalid', 'name'],
                filters: filters
            });

            var resultLocation = searchLocation.run().getRange({ start: 0, end: 100 });

            if (resultLocation != null && resultLocation.length > 0) {
                for (var i = 0; i < resultLocation.length; i++) {
                    var idLocation = resultLocation[i].getValue('internalid');
                    var nameLocation = resultLocation[i].getValue('name');
                    fLocation.insertSelectOption({ value: idLocation, text: nameLocation });
                }
            }

        }

        function saveRecord(scriptContext) {

            try {

                var objRecord = scriptContext.currentRecord;
                var state = objRecord.getValue({ fieldId: 'custpage_id_state' });

                var subsidiaria = Number(objRecord.getValue({ fieldId: 'custpage_id_subsi' }));
                var arAccount = Number(objRecord.getValue({ fieldId: 'custpage_id_aracc' }));
                var customer = Number(objRecord.getValue({ fieldId: 'custpage_id_customer' }));
                var curr = Number(objRecord.getValue({ fieldId: 'custpage_id_currency' }));
                var undepFounds = objRecord.getValue({ fieldId: 'custpage_id_undep' });
                var bank = Number(objRecord.getValue({ fieldId: 'custpage_id_bank' }));
                var date = objRecord.getValue({ fieldId: 'custpage_id_date' });
                var period = Number(objRecord.getValue({ fieldId: 'custpage_id_period' }));
                var rate = objRecord.getValue({ fieldId: 'custpage_id_exchange' });
                var department = Number(objRecord.getValue({ fieldId: 'custpage_id_depart' }));
                var vClass = Number(objRecord.getValue({ fieldId: 'custpage_id_class' }));
                var location = Number(objRecord.getValue({ fieldId: 'custpage_id_location' }));
                var method = Number(objRecord.getValue({ fieldId: 'custpage_id_method' }));
                var memo = objRecord.getValue({ fieldId: 'custpage_id_memo' });
                var checkNumber = objRecord.getValue({ fieldId: 'custpage_id_checknumber' });

                if (!state) {

                    if (!Number(subsidiaria)) {
                        alert(Mensaje1);
                        return false;
                    }

                    if (!Number(arAccount)) {
                        alert(Mensaje4);
                        return false;
                    }

                    if (!Number(customer)) {
                        alert(Mensaje7);
                        return false;
                    }

                    if (!Number(curr)) {
                        alert(Mensaje8);
                        return false;
                    }

                    if (((undepFounds == false || undepFounds == 'F') && !Number(bank)) || !undepFounds) {
                        alert(Mensaje5);
                        return false;
                    }

                    if (!Number(date)) {
                        alert(Mensaje13);
                        return false;
                    }

                    if (!Number(period)) {
                        alert(Mensaje6);
                        return false;
                    }

                    if (!Number(rate)) {
                        alert(Mensaje3);
                        return false;
                    }

                    if (!Number(method)) {
                        alert(Mensaje12);
                        return false;
                    }

                    if (enab_dep && pref_dep && !Number(department)) {
                        alert(Mensaje9);
                        return false;
                    }

                    if (enab_clas && pref_clas && !Number(vClass)) {
                        alert(Mensaje10);
                        return false;
                    }

                    if (enab_loc && pref_loc && !Number(location)) {
                        alert(Mensaje11);
                        return false;
                    }

                    validarSetupTaxSubsidiary(subsidiaria);

                    if (JSON.stringify(jsonSetupTax) == '{}') {
                        alert(Mensaje15);
                        return false;
                    }

                    if (flagCCyNt) {
                        alert(Mensaje21);
                    }

                    if (flagAcumulado) {
                        if (validarPagosPosteriores(date, customer, subsidiaria)) {
                            alert(Mensaje22);
                            return false;
                        }
                    }


                } else {
                    validarSetupTaxSubsidiary(subsidiaria);

                    //VALIDAR CHECK
                    if ((jsonSetupTax['check'] == true || jsonSetupTax['check'] == 'T') && !checkNumber) {
                        alert(Mensaje2);
                        return false;
                    }

                    //MULTIBOOKING
                    var jsonMB = [];

                    if (featureMB) {
                        var currencySub = search.lookupFields({ type: 'subsidiary', columns: ['currency'], id: subsidiaria });
                        currencySub = currencySub.currency[0].value;

                        if (jsonSetupTax['currencyValue'] != currencySub && jsonSetupTax['currencyValue'] != curr) {
                            var rowMB = objRecord.getLineCount({ sublistId: 'custpage_id_sublista_book' });

                            if (rowMB > 0) {
                                for (var i = 0; i < rowMB; i++) {
                                    var currencyBook = objRecord.getSublistValue({ sublistId: 'custpage_id_sublista_book', fieldId: 'custpage_id_currency', line: i });
                                    var exrateBook = objRecord.getSublistValue({ sublistId: 'custpage_id_sublista_book', fieldId: 'custpage_id_rate_book', line: i });

                                    if (jsonSetupTax['currencyText'] == currencyBook) {
                                        jsonMB.push({ 'currency': jsonSetupTax['currencyValue'], 'rate': exrateBook });
                                    }

                                }
                            }

                            if (jsonMB.length == 0) {
                                alert(Mensaje23);
                                return false;
                            }


                        }

                    }

                    //ITERACION SUBLISTA
                    var row = objRecord.getLineCount({ sublistId: 'custpage_id_sublist' });
                    var cant = 0;
                    var jsonInvoices = {};

                    if (row > 0) {
                        for (var i = 0; i < row; i++) {
                            
                            objRecord.selectLine({ sublistId: 'custpage_id_sublist', line: i });
                            var appl = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_check', line: i });
                            var tran = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_int', line: i });

                            var totalAmount = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_total', line: i });
                            var amtDue = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_due', line: i });
                            var payValue = objRecord.getCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_pay' });
                            var docType = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_doc', line: i });

                            var pay = parseFloat(payValue) || 0;
                            console.log("appl:", appl);
                            console.log("tran:", tran);
                            console.log("totalAmount:", totalAmount);
                            console.log("amtDue:", amtDue);
                            console.log("payValue:", payValue);
                            console.log("pay:", pay);

                            if (appl) {
                                if (!(parseFloat(pay) > 0)) {
                                    alert(Mensaje20 + tran + Mensaje16);
                                    return false;
                                }

                                // =======================================================
                                // PAYMENT VS TOTAL AMOUNT
                                // =======================================================
                                console.log("parseFloat(pay)", parseFloat(pay));
                                console.log("parseFloat(totalAmount): ", parseFloat(totalAmount));
                                console.log("Validacion payment: ", parseFloat(pay) > parseFloat(totalAmount));
                                if (parseFloat(pay) > parseFloat(totalAmount)) {
                                    alert('La transacción ' + tran + ' cuenta con un payment mayor al amount due');
                                    return false;
                                }

                                jsonInvoices[tran] = { 'total': totalAmount, 'due': amtDue, 'payment': pay, 'doc': docType };

                                var basesCM = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_bases', line: i });
                                var amountCM = objRecord.getSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_cm', line: i });

                                if (basesCM) {
                                    basesCM = basesCM.split(';');
                                    jsonInvoices[tran]['gravado'] = basesCM[0] || 0;
                                    jsonInvoices[tran]['nogravado'] = basesCM[1] || 0;
                                    jsonInvoices[tran]['exento'] = basesCM[2] || 0;
                                    jsonInvoices[tran]['iva'] = basesCM[3] || 0;
                                    jsonInvoices[tran]['graynogra'] = parseFloat(jsonInvoices[tran]['gravado']) + parseFloat(jsonInvoices[tran]['nogravado']);
                                    jsonInvoices[tran]['totalcm'] = amountCM;
                                }

                                cant++;

                            }
                        }

                        if (cant == 0) {
                            alert(Mensaje18);
                            return false;
                        }

                    } else {
                        alert(Mensaje19);
                        return false;
                    }

                    //CREADO RECORD LOG
                    var latamtaxLog = record.create({ type: 'customrecord_lmry_new_latamtax_sales_log' });

                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_subsidiary', subsidiaria);
                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_araccount', arAccount);
                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_customer', customer);
                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_currency', curr);

                    if (undepFounds == false || undepFounds == 'F') {
                        latamtaxLog.setValue('custrecord_lmry_new_latamtax_bank', bank);
                    }

                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_date', date);
                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_period', period);
                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_rate', rate);

                    if (memo) {
                        latamtaxLog.setValue('custrecord_lmry_new_latamtax_memo', memo);
                    }

                    if (checkNumber) {
                        latamtaxLog.setValue('custrecord_lmry_new_latamtax_check', checkNumber);
                    }

                    if (department) {
                        latamtaxLog.setValue('custrecord_lmry_new_latamtax_department', department);
                    }

                    if (vClass) {
                        latamtaxLog.setValue('custrecord_lmry_new_latamtax_class', vClass);
                    }

                    if (location) {
                        latamtaxLog.setValue('custrecord_lmry_new_latamtax_location', location);
                    }

                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_method', method);

                    if (jsonMB.length > 0) {
                        // console.log('DATOS MULTIBOOKING (jsonMB):', JSON.stringify(jsonMB));
                        latamtaxLog.setValue('custrecord_lmry_new_latamtax_multibook', JSON.stringify(jsonMB));
                    }


                    // console.log('ESTRUCTURA FINAL DE FACTURAS (jsonInvoices):', JSON.stringify(jsonInvoices, null, 2));
                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_invoices', JSON.stringify(jsonInvoices));
                    latamtaxLog.setValue('custrecord_lmry_new_latamtax_status', 'Preview');

                    var logid = latamtaxLog.save({ ignoreMandatoryFields: true, disableTriggers: true });
                    objRecord.setValue({ fieldId: 'custpage_id_state', value: logid });

                }

                return true;

            } catch (err) {
                alert('SE PRESENTÓ UN ERROR. NO SE PUEDE CONTINUAR');
                library.sendemail('[saveRecord] ' + err, LMRY_script);
                libLog.doLog({ title: "[ saveRecord ]", message: err, relatedScript: LMRY_script });
                return false;
            }

        } 

        function validarSetupTaxSubsidiary(subsidiaria) {

            var searchSetupTax = search.create({
                type: 'customrecord_lmry_setup_tax_subsidiary', filters: [{ name: 'isinactive', operator: 'is', values: 'F' }, { name: 'custrecord_lmry_setuptax_subsidiary', operator: 'is', values: subsidiaria }],
                columns: ['custrecord_lmry_setuptax_currency', 'custrecord_lmry_setuptax_check']
            });

            var resultSetupTax = searchSetupTax.run().getRange({ start: 0, end: 1 });

            if (resultSetupTax != null && resultSetupTax.length == 1) {
                jsonSetupTax = { 'currencyValue': resultSetupTax[0].getValue('custrecord_lmry_setuptax_currency'), 'currencyText': resultSetupTax[0].getText('custrecord_lmry_setuptax_currency'), 'check': resultSetupTax[0].getValue('custrecord_lmry_setuptax_check') };
                console.log('CONFIGURACIÓN IMPOSITIVA (jsonSetupTax):', jsonSetupTax);
            }

        }

        function validarPagosPosteriores(fecha, customer, subsidiaria) {

            var fecha = format.format({ value: fecha, type: format.Type.DATE });

            var searchPagos = search.create({
                type: "customrecord_lmry_new_latamtax_sales_log",
                filters: [["formulatext: {custrecord_lmry_new_latamtax_payment}", "isnotempty", ""], "AND",
                ["custrecord_lmry_new_latamtax_payment.trandate", "after", fecha], "AND", ["custrecord_lmry_new_latamtax_customer", "anyof", customer]]
            });

            var resultPagos = searchPagos.run().getRange({ start: 0, end: 1 });

            if (resultPagos.length == 1) {
                return true;
            }

            return false;

        }

        function validarBankCurrency(undepFounds, subsidiaria, bank, curr) {

            if (undepFounds == false || undepFounds == 'F') {
                var currencyBank = record.load({ type: 'account', id: bank });
                currencyBank = currencyBank.getValue('currency');

                var currencySub = search.lookupFields({ type: 'subsidiary', columns: ['currency'], id: subsidiaria });
                currencySub = currencySub.currency[0].value;

                return (currencyBank == currencySub || currencyBank == curr);

            }

            return true;

        }

        function markAll() {

            try {

                var objRecord = currentRecord.get();
                var cantidad = objRecord.getLineCount({ sublistId: 'custpage_id_sublist' });

                for (var i = 0; i < cantidad; i++) {
                    objRecord.selectLine({ sublistId: 'custpage_id_sublist', line: i });
                    var check = objRecord.setCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_check', value: true });
                }

            } catch (err) {
                console.error(err);
                library.sendemail('[markAll] ' + err, LMRY_script);
            }

        }

        function desmarkAll() {
            try {

                var objRecord = currentRecord.get();
                var cantidad = objRecord.getLineCount({ sublistId: 'custpage_id_sublist' });

                for (var i = 0; i < cantidad; i++) {
                    objRecord.selectLine({ sublistId: 'custpage_id_sublist', line: i });
                    var check = objRecord.setCurrentSublistValue({ sublistId: 'custpage_id_sublist', fieldId: 'custpage_id_check', value: false });
                }

            } catch (err) {
                console.error(err);
                library.sendemail('[desmarkAll] ' + err, LMRY_script);
            }
        }

        function funcionCancel() {
            try {
                var output = url.resolveScript({
                    scriptId: 'customscript_lmry_newlatamtax_sales_stlt',
                    deploymentId: 'customdeploy_lmry_newlatamtax_sales_stlt',
                    returnExternalUrl: true
                });

                output = output.replace('forms', 'system'),

                    // Para reemplazar extsystem - 2019-11-08
                    output = output.replace('extsystem', 'app');

                window.location.href = output;
            } catch (err) {
                console.error(err);
                library.sendemail('[funcionCancel] ' + err, LMRY_script);
            }

        }

        function setDisplayField(recordObj, fieldId, isDisplay) {
            isDisplay = isDisplay || false;
            var fieldObj = recordObj.getField({ fieldId: fieldId });
            if (fieldObj) {
                fieldObj.isVisible = isDisplay;
                fieldObj.isMandatory = isDisplay;
                var element = document.getElementById(fieldId + "_fs");
                if (element) {
                    var wrapperDiv = element.closest(".uir-field-wrapper");
                    if (wrapperDiv) {
                        wrapperDiv.style.display = (isDisplay) ? "" : "none";
                    }
                }
            }
        }

        function setArsValueFromUsd(recordObj, sublistId, fieldIdUSD, fieldIdARS, exchangeRate, lineIndex) {
            var valUSD = 0;

            if (lineIndex !== undefined && lineIndex !== null && lineIndex >= 0) {
                valUSD = recordObj.getSublistValue({
                    sublistId: sublistId,
                    fieldId: fieldIdUSD,
                    line: lineIndex
                });
                console.log('Leído con getSublistValue (Línea ' + lineIndex + '): ' + valUSD);
            } else {
                valUSD = recordObj.getCurrentSublistValue({
                    sublistId: sublistId,
                    fieldId: fieldIdUSD
                });
                console.log('Leído con getCurrentSublistValue: ' + valUSD);
            }

            var floatUSD = parseFloat(valUSD || 0);
            var floatRate = parseFloat(exchangeRate || 0);

            if (!isNaN(floatRate) && floatRate > 0 && !isNaN(floatUSD)) {
                var valARS = floatUSD * floatRate;
                valARS = valARS.toFixed(2);
                console.log('Resultado ARS: ' + valARS);

                try {
                    recordObj.setCurrentSublistValue({
                        sublistId: sublistId,
                        fieldId: fieldIdARS,
                        value: valARS,
                        ignoreFieldChange: true
                    });
                } catch (e) {
                    console.error('Error escribiendo en campo: ' + e.message);
                }
            } else {
                recordObj.setCurrentSublistValue({
                    sublistId: sublistId,
                    fieldId: fieldIdARS,
                    value: '',
                    ignoreFieldChange: true
                });
            }
        }

        return {
            pageInit: pageInit,
            fieldChanged: fieldChanged,
            /*postSourcing: postSourcing,
            sublistChanged: sublistChanged,
            lineInit: lineInit,*/
            validateField: validateField,
            markAll: markAll,
            desmarkAll: desmarkAll,
            funcionCancel: funcionCancel,
            //setearCountry : setearCountry,
            validateLine: validateLine,
            /*validateInsert: validateInsert,
            validateDelete: validateDelete,*/
            saveRecord: saveRecord
        };

    });