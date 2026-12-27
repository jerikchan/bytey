// Compatible voice recordings may survive vocabulary-only editorial revisions.
export const compatibleVoiceVersion = `prior.id=current.id
 AND prior.version<current.version AND prior.epoch=current.epoch
 AND json_type(current.payload,'$.speaking.vocabularyDetails')='array'
 AND json_remove(prior.payload,'$.speaking.vocabularyDetails','$.karat','$.related','$.followUps','$.extension','$.difficulty')=json_remove(current.payload,'$.speaking.vocabularyDetails','$.karat','$.related','$.followUps','$.extension','$.difficulty')`;
