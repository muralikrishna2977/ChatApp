// The server returns messages in several shapes (direct history, group history,
// group socket events). Everything is normalized to one shape before rendering:
//
// { key, senderId, senderName, isMine, text, time, fileUrl, fileName, fileType, replyTo, deleted }
//
// A message is identified by its sender and timestamp (see `key`); only the sender
// can delete it, so (senderId, time) is enough for the server to find it.

export function conversationKey(type, id) {
  return `${type}:${id}`;
}

function normalize({ senderId, senderName, text, time, fileUrl, fileName, fileType, replyTo, deleted }, selfId) {
  const stamp = String(time);
  const message = {
    key: `${senderId}:${stamp}`,
    senderId,
    senderName: senderName || null,
    isMine: senderId === selfId,
    text: text || "",
    time: stamp,
    fileUrl: fileUrl || null,
    fileName: fileName || "",
    fileType: fileType || null,
    replyTo: replyTo || null,
    deleted: false,
  };
  return deleted ? markDeleted(message) : message;
}

// Strips a message down to the "This message is deleted" placeholder.
export function markDeleted(message) {
  return {
    ...message,
    text: "",
    fileUrl: null,
    fileName: "",
    fileType: null,
    replyTo: null,
    deleted: true,
  };
}

// A reply quoting a deleted message should no longer show the quoted content.
export function markReplyDeleted(message, senderId, time) {
  const reply = message.replyTo;
  if (!reply || reply.deleted || reply.senderId !== senderId || reply.time !== time) return message;
  return { ...message, replyTo: { ...reply, text: "", fileType: undefined, deleted: true } };
}

export function fromDirectMessage(raw, selfId) {
  return normalize(
    {
      senderId: raw.senderid,
      text: raw.sendmessage || raw.caption,
      time: raw.time,
      fileUrl: raw.fileUrl,
      fileName: raw.fileName ?? raw.filename,
      fileType: raw.fileType,
      replyTo: raw.replyTo,
      deleted: raw.deleted,
    },
    selfId
  );
}

export function fromGroupHistory(raw, selfId) {
  return normalize(
    {
      senderId: raw.sender_id,
      senderName: raw.sender_name,
      text: raw.message,
      time: raw.sent_time,
      fileUrl: raw.fileUrl,
      fileName: raw.fileName,
      fileType: raw.fileType,
      replyTo: raw.replyTo,
      deleted: raw.deleted,
    },
    selfId
  );
}

export function fromGroupEvent(event, selfId) {
  return normalize(
    {
      senderId: event.senderid,
      senderName: event.sendername,
      text: event.message,
      time: event.timestamp,
      fileUrl: event.fileUrl,
      fileName: event.fileName,
      fileType: event.fileType,
      replyTo: event.replyTo,
      deleted: event.deleted,
    },
    selfId
  );
}

export function createOutgoingMessage({ selfId, selfName, text, time, fileUrl, fileName, fileType, replyTo }) {
  return normalize(
    { senderId: selfId, senderName: selfName, text, time, fileUrl, fileName, fileType, replyTo },
    selfId
  );
}
