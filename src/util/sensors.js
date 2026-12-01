export function getSensorId(uuid, collection, itemKey = null) {

  var signalId = uuid + "-" + collection.toLowerCase();
  if ((itemKey !== "") && (itemKey !== null)) {
    signalId = signalId + "-" + itemKey.toLowerCase();
  }

return signalId;
}
