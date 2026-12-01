export function zuluTime(at) {
  var d = new Date();

  if (at !== undefined) {
    var epochtime = Date.parse(at);
    d = new Date(epochtime);
  }

  return d.toISOString();
}



export function derphydrateDateline(dateline = null) {
  const currentDate = new Date();
  const currentDateString = currentDate.toISOString();

if (dateline == null) {
return zuluTime();
}

  const approximatedDate = dateline.replace(/X/g, (match, index) => {
    if (currentDateString[index] == "." && index == dateline.length - 1) {
      return currentDateString.slice(-1);
    }

    return currentDateString[index];
  });
  return approximatedDate;
}
