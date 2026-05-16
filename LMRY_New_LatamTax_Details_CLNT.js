/* = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = =\
||   This script for customer center (Time)                     ||
||                                                              ||
||  File Name: LMRY_New_LatamTax_Details_CLNT.js				        ||
||                                                              ||
||  Version Date         Author        Remarks                  ||
||  2.0     Oct 30 2025  J. Guembes    Use Script 2.0           ||
 \= = = = = = = = = = = = = = = = = = = = = = = = = = = = = = = */
/**
 * @NApiVersion 2.0
 * @NScriptType ClientScript
 * @NModuleScope Public
 */
define(['N/url', 'N/record', 'N/currency', 'N/currentRecord', 'N/ui/dialog', 'N/runtime', 'N/search', '../Latam_Library/LMRY_libSendingEmailsLBRY_V2.0', '../Latam_Library/LMRY_Log_LBRY_V2.0'],

  function(url, record, currency, currentRecord, dialog, runtime, search, library, libLog) {

    var subsi_OW = runtime.isFeatureInEffect({
      feature: "SUBSIDIARIES"
    });
    var idLog = '';
    var LMRY_script = 'LMRY_New_LatamTax_Details_CLNT.js';
    var Language = runtime.getCurrentScript().getParameter({
      name: 'LANGUAGE'
    });
    Language = Language.substring(0, 2);

    //Traducción de campos
    switch (Language) {
      case 'es':
        var Mensaje1 = 'La base o retención está vacía';
        var Mensaje2 = 'El pago de la factura';
        var Mensaje3 = ' es menor que sus retenciones';
        var Mensaje4 = 'Usted no ha seleccionado ';
        var Mensaje5 = ' retenciones, ¿Está seguro? ';
        var Mensaje6 = 'Se presentó un error. No se puedo continuar con el proceso';
        var Mensaje7 = 'Debe ingresar el número de serie en la línea ';
        var Mensaje8 = 'Debe ingresar el código de retención en la línea ';
        break;

      case 'pt':
        var Mensaje1 = 'A base ou retenção está vazia';
        var Mensaje2 = 'O pagamento da fatura';
        var Mensaje3 = ' é menos do que suas retenções';
        var Mensaje4 = 'Você não selecionou ';
        var Mensaje5 = ' retenções. Tem certeza?';
        var Mensaje6 = 'Um erro ocorreu. Eu não posso continuar com o processo';
        var Mensaje7 = 'Você deve inserir o número de série na linha ';
        var Mensaje8 = 'Você deve inserir o código de retenção na linha ';
        break;

      default:
        var Mensaje1 = 'The base or retention is empty';
        var Mensaje2 = 'The payment for the bill';
        var Mensaje3 = ' is less than your withholdings';
        var Mensaje4 = 'You have not selected ';
        var Mensaje5 = ' withholdings. Are you sure?';
        var Mensaje6 = 'An error occurred. I cannot continue with the process';
        var Mensaje7 = 'Insert a value for Latam - Serie in the line: ';
        var Mensaje8 = 'Insert a value for Latam - Withholding Voucher in the line: ';
    }

    var cachedRate = 0;

    function pageInit(scriptContext) {
      try {
        var objRecord = scriptContext.currentRecord;
        // custpage_ -> campo temporal de UI, creado en tiempo de ejecución
        idLog = objRecord.getValue('custpage_st_proc');

        // Consulta del tipo de cambio
        cachedRate = currency.exchangeRate({
          source: 'USD',
          target: 'ARS',
          date: new Date()    // fecha en la cual Netsuite buscará el tipo de cambio
        });
      } catch (err) {
        library.sendemail('[pageInit] ' + err, LMRY_script);
        // log.error('Error pageInit', e.message);
      }
    }

    // =============================================================
    // C1352
    // =============================================================
    
    function fieldChanged(scriptContext) {
        try {
            var sublistId = scriptContext.sublistId;
            var fieldId = scriptContext.fieldId;
            var rec = scriptContext.currentRecord;

            // 1. Filtro de sublista
            if (sublistId !== 'custpage_id_sub') {
                return;
            }

            // 2. TRIGGER: El usuario edita el valor en PESOS manualmente
            if (fieldId === 'sub_imp_cal_ars') {
                var arsValue = parseFloat(rec.getCurrentSublistValue({ 
                    sublistId: sublistId, // Corregido: Clave y Valor explícitos
                    fieldId: 'sub_imp_cal_ars' 
                })) || 0;

                if (arsValue >= 0 && cachedRate > 0) {
                    // LÓGICA: ARS / Tasa = USD
                    var usdValue = arsValue / cachedRate;

                    rec.setCurrentSublistValue({
                        sublistId: sublistId,
                        fieldId: 'sub_imp_cal',
                        value: usdValue.toFixed(2),
                        ignoreFieldChange: true 
                    });
                }
            }

            // 3. TRIGGER: El usuario marca el Checkbox (Carga inicial USD -> ARS)
            if (fieldId === 'sub_check') {
                var isChecked = rec.getCurrentSublistValue({ 
                    sublistId: sublistId, 
                    fieldId: 'sub_check' 
                });
                
                if (isChecked && cachedRate > 0) {
                    var usdAmountRem = rec.getCurrentSublistValue({
                      sublistId: sublistId,
                      fieldId: 'sub_imp_app'
                    }) || 0;
                  
                    var usdAmount = parseFloat(rec.getCurrentSublistValue({ 
                        sublistId: sublistId, 
                        fieldId: 'sub_imp_cal' 
                    })) || 0;

              
                    var arsAmountRem = usdAmountRem * cachedRate;
                    var arsAmount = usdAmount * cachedRate;

                    rec.setCurrentSublistValue({
                        sublistId: sublistId,
                        fieldId: 'sub_imp_app_ars',
                        value: arsAmountRem.toFixed(2),
                        ignoreFieldChange: true
                    });

                    rec.setCurrentSublistValue({
                        sublistId: sublistId,
                        fieldId: 'sub_imp_cal_ars',
                        value: arsAmount.toFixed(2),
                        ignoreFieldChange: true
                    });
                } else {
                  rec.setCurrentSublistValue({
                    sublistId: sublistId,
                    fieldId: 'sub_imp_app_ars',
                    value: '',
                    ignoreFieldChange: true
                  });

                  rec.setCurrentSublistValue({
                    sublistId: sublistId,
                    fieldId: 'sub_imp_cal_ars',
                    value: '',
                    ignoreFieldChange: true
                  });
                }
            }

        } catch (e) {
            log.error('Error en fieldChanged', e.message);
        }
    }

    /**
     * Realiza la conversión de moneda y setea el valor en el campo destino.
     * @param {Object} currentRec - El registro actual.
     * @param {String} sourceFieldId - ID del campo origen (el que se editó).
     * @param {String} targetFieldId - ID del campo destino (el que se calculará).
     * @param {Boolean} isInverse - FALSE: Multiplica (USD->ARS). TRUE: Divide (ARS->USD).
     * */
    function calculateAndSetCurrency(currentRec, sourceFieldId, targetFieldId, isInverse) {
      if (!currency) return; // Seguridad si falla la carga del módulo

      // 1. Obtenemos valor origen
      var sourceValue = currentRec.getCurrentSublistValue({
        sublistId: SUBLIST,
        fieldId: sourceFieldId
      }) || 0;

      // 2. Obtener Tasa de Cambio (Siempre pedimos USD -> ARS)
      // Nota: Si tus cuentas usan otras monedas, deberías leer la moneda de la transacción
      var exchangeRate = currency.exchangeRate({
        source: 'USD',
        target: 'ARS',
        date: new Date()
      });

      if (!exchangeRate || exchangeRate === 0) return;

      var targetValue = 0;

      // 3. Realizar el cálculo matemático
      if (isInverse) {
        // Cálculo Inverso: Pesos a Dólares (ARS / Tasa = USD)
        targetValue = parseFloat(sourceValue) / parseFloat(exchangeRate);
      } else {
        // Cálculo Normal: Dólares a Pesos (USD * Tasa = ARS)
        targetValue = parseFloat(sourceValue) * parseFloat(exchangeRate);
      }

      // 4. Setear el valor calculado (evitando bucles con ignoreFieldChange)
      currentRec.setCurrentSublistValue({
        sublistId: SUBLIST,
        fieldId: targetFieldId,
        value: targetValue.toFixed(2),
        ignoreFieldChange: true 
      });
    } 
    // ==============================================================

    function funcionCancel() {

      try {

        record.delete({
          type: 'customrecord_lmry_new_latamtax_sales_log',
          id: idLog
        });

        var output = url.resolveScript({
          scriptId: 'customscript_lmry_newlatamtax_sales_stlt',
          deploymentId: 'customdeploy_lmry_newlatamtax_sales_stlt',
          returnExternalUrl: false
        });

      	//output = output.replace('forms','system'),
      	window.location.href = output;

      } catch (err) {
        alert(Mensaje6);
        library.sendemail('[funcionCancel]' + err, LMRY_script);
        libLog.doLog({ 
          title: "[ funcionCancel ]", 
          message: err, 
          relatedScript: LMRY_script 
        });
        return false;
      }
    }

    function saveRecord(scriptContext) {

      try {

        var objRecord = scriptContext.currentRecord;
        var row = objRecord.getLineCount({
          sublistId: 'custpage_id_sub'
        });
        var contador = 0,
        contadorCheck = 0;
        var arrayNoRet = [];
        var arrayEdited = [];
        var jsonPaymentRet = {};
        //Array para Serie y Comprobante
        var arrayInvoicing = {};

        var subsidiary = objRecord.getValue('id_subsi');
        var licenses = library.getLicenses(subsidiary);
        var feature = library.getAuthorization(550, licenses);

        if (row > 0) {
          for (var i = 0; i < row; i++) {
            var check = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_check',
              line: i
            });
            var orden = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_id',
              line: i
            });
            var paymentHidden = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_pago',
              line: i
            });
            var amount = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_imp_cal',
              line: i
            });
            var serieInv = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_serie_inv',
              line: i
            }) || '';
            var numComprobante = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_comprobante',
              line: i
            }) || '';
            var nationalContributory = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_tip_ret',
              line: i
            }) || '';
            var natxcont = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_by_subsidiary',
              line: i
            });

            var invoice = objRecord.getSublistValue({
              sublistId: 'custpage_id_sub',
              fieldId: 'sub_transa',
              line: i
            });

            nationalContributory = nationalContributory.match(/>(\d+)</)[1];
            invoice = invoice.split(">");
            invoice = (invoice[1].split("<"))[0];

            if (!check) {
              arrayNoRet.push({
                'invoice': invoice, 
                'orden': orden
              });
              contador++;
            } else {

              if (serieInv == '' || serieInv == null) {
                alert(Mensaje7 + (i + 1));
                return false;
              }
              if (numComprobante == '' || numComprobante == null) {
                alert(Mensaje8 + (i + 1));
                return false;
              }
              contadorCheck++;
              if (jsonPaymentRet[invoice] == null || jsonPaymentRet[invoice] == undefined) {
                jsonPaymentRet[invoice] = {
                  'payment': paymentHidden,
                  'retencion': 0
                };
              }

              jsonPaymentRet[invoice]['retencion'] += parseFloat(amount);

              //EDITED
              if (feature) {
                var amountRemaining = objRecord.getSublistValue({
                  sublistId: 'custpage_id_sub',
                  fieldId: 'sub_imp_app',
                  line: i
                });
                

                if (!amount || !amountRemaining) {
                  alert(Mensaje1);
                  return false;
                }

                
                arrayEdited.push({
                  'invoice': invoice,
                  'orden': orden,
                  'base': amountRemaining, 
                  'amount': amount
                });
              }
              //SERIE Y COMPROBANTE
              
              if (!arrayInvoicing[invoice]) {
                arrayInvoicing[invoice] = {};
              }
              
              if (nationalContributory) {
                if (natxcont == 'True' || natxcont == true) {
                  nationalContributory = 'NT' + nationalContributory;
                } else {
                  nationalContributory = 'CC' + nationalContributory;
                }
                arrayInvoicing[invoice][nationalContributory] = ({
                  'invserie': serieInv, 
                  'comprobante': numComprobante 
                });
              }

            }

          }

          //VALIDACION Q EL PAYMENT SEA MAYOR QUE LA SUMA DE RETENCIONES X BILL
          if (contadorCheck > 0) {
            for (var i in jsonPaymentRet) {
              if (jsonPaymentRet[i]['payment'] <= jsonPaymentRet[i]['retencion']) {
                alert(Mensaje2 + i + Mensaje3);
                return false;
              }
            }
          }


        } //FIN CUANDO SI HAY LINEAS
        
        record.submitFields({
          type: 'customrecord_lmry_new_latamtax_sales_log',
          id: idLog,
          values: {
            custrecord_lmry_new_latamtax_noretention: JSON.stringify(arrayNoRet),
            custrecord_lmry_new_latamtax_edited: JSON.stringify(arrayEdited),
            custrecord_lmry_new_latamtax_serie_comp: JSON.stringify(arrayInvoicing)
          }
        });

        if (row > 0 && contador > 0) {
          return confirm(Mensaje4 + contador + Mensaje5);
        }

        return true;

      } catch (err) {
        alert(Mensaje6);
        library.sendemail('[saveRecord]' + err, LMRY_script);
        libLog.doLog({ 
          title: "[ saveRecord ]", 
          message: err, 
          relatedScript: LMRY_script 
        });
        return false;
      }
    }

    return {
      pageInit : pageInit,
      funcionCancel : funcionCancel,
      fieldChanged : fieldChanged,
      saveRecord: saveRecord
    };

  });