import {sqliteTable, text, integer, primaryKey} from 'drizzle-orm/sqlite-core'
export const rooms=sqliteTable('rooms',{id:text().primaryKey(), rev:integer().notNull(), modified:integer().notNull()})
export const codes=sqliteTable('codes',{hash:text().primaryKey(), room:text().notNull()})
export const limits=sqliteTable('limits',{ip:text().primaryKey(), data:text().notNull()})
function records(name:string){
 return sqliteTable(name,{room:text().notNull(), id:text().notNull(), payload:text().notNull()},t=>[primaryKey({columns:[t.room,t.id]})])
}
export const accounts=records('accounts')
export const profiles=records('profiles')
export const events=records('events')
export const access_log=records('access_log')
export const hospitals=records('hospitals')
export const messages=records('messages')
export const alerts=records('alerts')
export const sessions=records('sessions')
export const transfers=records('transfers')
