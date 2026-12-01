function validateAuthorizationRecord(record,{applicationId,redirectUri,now=Date.now(),maxAgeMs=90000}) {
 if(!record)return {valid:false,reason:'code_unknown_or_replayed'};
 if(!Number.isFinite(record.createdAt)||now<record.createdAt||now-record.createdAt>maxAgeMs)return {valid:false,reason:'code_expired'};
 if(record.applicationId!==applicationId)return {valid:false,reason:'application_mismatch'};
 if(record.redirectUri!==redirectUri)return {valid:false,reason:'redirect_mismatch'};
 return {valid:true};
}
module.exports={validateAuthorizationRecord};
