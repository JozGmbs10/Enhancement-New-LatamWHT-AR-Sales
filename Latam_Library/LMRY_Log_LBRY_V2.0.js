/**
 *@Author diego@latamready.com 
 *@NApiVersion 2.0
 *@NModuleScope Public
 *@Name LMRY_Log_LBRY_V2.0.js
 */
define(["N/runtime", "N/record", "N/log", "N/util", "N/suiteAppInfo", "./LMRY_Log_Constants_LBRY"],
  function (runtime, record, log, util, suiteAppInfo, constants) {

    var isClientScript = false;
    function getBundleInfo() {
      var bundleInfo = {};
      var scriptObj = runtime.getCurrentScript();
      if (scriptObj.getRemainingUsage() > 16) {
        bundleInfo = suiteAppInfo.listInstalledBundles();
        if (bundleInfo) {
          for (var i = 0; i < bundleInfo.length; i++) {
            if (bundleInfo[i]) {
              delete bundleInfo[i]["description"];
            }
          }
        }
      }

      return bundleInfo;
    }

    function getScriptInfo() {
      var scriptObj = runtime.getCurrentScript();
      var scriptInfo = {};
      try {
        scriptInfo = {
          id: scriptObj.id || "",
          deploymentId: scriptObj.deploymentId || "",
          remainingUsage: scriptObj.getRemainingUsage(),
          executionContext: runtime.executionContext,
          netsuiteVersion: runtime.version,
          isClientScript: isClientScript
        };

        if (!isClientScript && scriptObj.id) {
          scriptInfo["apiVersion"] = scriptObj.apiVersion;
          scriptInfo["bundleIds"] = scriptObj.bundleIds;
        }
      } catch (err) {
        log.debug("[ getScriptInfo ]", err);
      }
      return scriptInfo;
    }

    function getFeaturesInfo() {
      var features = [], preferences = [];
      Object.keys(constants.FEATURES).forEach(function (featureName) {
        var isActive = runtime.isFeatureInEffect({ feature: featureName });
        if (isActive && (isActive == true || isActive == "T")) {
          features.push(featureName);
        }
      });

      var userObj = runtime.getCurrentUser();
      Object.keys(constants.ACC_PREFERENCES).forEach(function (preferenceName) {
        var isActive = userObj.getPreference({ name: preferenceName });
        if (isActive && (isActive == true || isActive == "T")) {
          preferences.push(preferenceName);
        }
      });

      return { features: features, accPreferences: preferences };
    }

    function getUserPermissions() {
      var permissions = {};
      var userObj = runtime.getCurrentUser();
      if (userObj && userObj.roleId != "administrator") {
        Object.keys(constants.PERMISSIONS).forEach(function (permissionName) {
          var permission = userObj.getPermission({ name: permissionName });
            permissions[permissionName] = permission;
        });
      }
      return permissions;
    }

    function toString(value) {
      value = value || "";
      if (typeof value == "object") {
        //Algunos objetos en 2.1 y Client Script devuelve un objecto vacio en JSON.stringify
        if (JSON.stringify(value) == "{}") {
          //Si es un objeto Error
          if (value instanceof Error) {
            value = {
              "type": value.type,
              "name": value.name,
              "message": value.message,
              "cause": value.cause,
              "stack": value.stack,
              "id": value.id,
              "lineNumber": value.lineNumber,
              "fileName": value.fileName
            };
          } else {
            return value + "";
          }
        }
        return JSON.stringify(value);
      } else {
        return String(value);
      }
    }

    function doLog(options, message, relatedScript, userId, subsidiaryId, relatedTransaction, extra, noBundleInfo) {
      try {
        var title = "";
        if (util.isObject(options)) {
          title = options["title"];
          message = options["message"];
          relatedScript = options["relatedScript"];
          userId = options["userId"];
          subsidiaryId = options["subsidiaryId"];
          relatedTransaction = options["relatedTransaction"];
          extra = options["extra"];
          noBundleInfo = options["noBundleInfo"] || false;
        } else {
          title = options || "";
        }

        message = message || "";
        relatedScript = relatedScript || "";
        userId = userId || "";
        subsidiaryId = subsidiaryId || "";
        relatedTransaction = relatedTransaction || "";
        extra = extra || "";
        noBundleInfo = noBundleInfo || false;

        try {
          if (window) {
            isClientScript = true;
          }
        } catch (err) {
          log.debug("isClientScript", false);
        }

        var userObj = runtime.getCurrentUser();
        var userInfo = {
          id: userObj.id,
          role: userObj.role,
          roleId: userObj.roleId,
          name: userObj.name,
          email: userObj.email,
          subsidiary: userObj.subsidiary
        };

        var relatedUserId = userId || userInfo.id;

        var scriptInfo = getScriptInfo();
        var relatedScript = relatedScript || scriptInfo.id;

        var userPermissions = {}, featuresInfo = {}, bundleInfo = {};

        if (!isClientScript) {
          userPermissions = getUserPermissions();
          featuresInfo = getFeaturesInfo();
          if (!noBundleInfo) {
            bundleInfo = getBundleInfo();
          }
        }

        var recordLog = record.create({
          type: "customrecord_lmry_system"
        });

        recordLog.setValue({ fieldId: "custrecord_lmry_log_script_id", value: scriptInfo.id });
        recordLog.setValue({ fieldId: "custrecord_lmry_log_deployment_id", value: scriptInfo.deploymentId });
        recordLog.setValue({ fieldId: "custrecord_lmry_log_title", value: title });
        message = toString(message);
        recordLog.setValue({ fieldId: "custrecord_lmry_log_message", value: message.substring(0, 1e6) });
        recordLog.setValue({ fieldId: "custrecord_lmry_log_related_script_id", value: relatedScript });
        recordLog.setValue({ fieldId: "custrecord_lmry_log_related_user_id", value: relatedUserId });
        recordLog.setValue({ fieldId: "custrecord_lmry_log_subsidiary_id", value: subsidiaryId });
        relatedTransaction = toString(relatedTransaction);
        var strTransaction = relatedTransaction.substring(0, 4e3);
        recordLog.setValue({ fieldId: "custrecord_lmry_log_transaction_id", value: strTransaction });
        var strUserInfo = JSON.stringify(userInfo).substring(0, 4e3);
        recordLog.setValue({ fieldId: "custrecord_lmry_log_user_info", value: strUserInfo });
        var strPermissions = JSON.stringify(userPermissions).substring(0, 1e6);
        recordLog.setValue({ fieldId: "custrecord_lmry_log_permissions", value: strPermissions });
        var strScriptInfo = JSON.stringify(scriptInfo).substring(0, 4e3);
        recordLog.setValue({ fieldId: "custrecord_lmry_log_script_info", value: strScriptInfo });
        var strFeatures = JSON.stringify(featuresInfo).substring(0, 1e6);
        recordLog.setValue({ fieldId: "custrecord_lmry_log_features", value: strFeatures });
        var strBundleInfo = JSON.stringify(bundleInfo).substring(0, 1e6);
        recordLog.setValue({ fieldId: "custrecord_lmry_log_bundles_info", value: strBundleInfo });
        extra = toString(extra) || "";
        var strExtra = extra.substring(0, 4e3) || "";
        recordLog.setValue({ fieldId: "custrecord_lmry_log_extra", value: strExtra });
        recordLog.save({ enableSourcing: false, ignoreMandatory: true, disableTriggers: true });

      } catch (err) {
        log.error("[ doLog ]", err);
      }
    }

    return {
      doLog: doLog
    }
  });
