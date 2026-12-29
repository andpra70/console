import { arch, cpus, hostname, release, type } from 'node:os'
import type { DataTable, Report } from '../../shared/dashboard'
import { cached, columns, command, lines, percentage, read, usageTone } from './linux'
import { signals } from './metrics'
import { volumes } from './storage'

const hardware = cached(async () => {
  const [description, cpu, vendor, product, bios, boot] = await Promise.all([
    read('/etc/os-release'), command('lscpu'),
    read('/sys/class/dmi/id/sys_vendor'), read('/sys/class/dmi/id/product_name'),
    read('/sys/class/dmi/id/bios_version'), command('uptime', ['-s']),
  ])
  const fields = Object.fromEntries(lines(cpu).map((line) => {
    const split = line.indexOf(':')
    return [line.slice(0, split), line.slice(split + 1).trim()]
  }))
  const os = description.match(/^PRETTY_NAME="?([^"\n]+)/m)?.[1]
  const logical = Number(fields['CPU(s)']) || cpus().length
  const model = fields['Model name'] || cpus()[0]?.model
  const sockets = Number(fields['Socket(s)'])
  const cores = Number(fields['Core(s) per socket']) * sockets
  return { os, model, logical, cores, sockets, fields, boot, vendor, product, bios }
}, 300_000)

export async function status(): Promise<Report> {
  const [info, { memory, sample, load, uptime, cgroup }, mounts] = await Promise.all([hardware(), signals(), volumes()])
  const root = mounts.find((item) => item.mount === '/')
  const property = columns('Proprietà', 'Valore')
  const { fields } = info
  return {
    sample,
    metrics: [
      { label: 'Utilizzo CPU', value: sample.cpu, format: 'percent', percent: sample.cpu ?? undefined, detail: info.logical + ' CPU logiche' },
      { label: 'RAM utilizzata', value: sample.ram, format: 'percent', percent: sample.ram ?? undefined, detail: 'Memoria fisica' },
      { label: 'Disco principale', value: root?.fill ?? null, format: 'percent', percent: root?.fill, tone: root && usageTone(root.fill), detail: root?.mount },
      { label: 'Uptime', value: uptime, format: 'duration', detail: 'Dall’avvio del kernel' },
    ],
    tables: [{
      title: 'Sistema', source: 'uname · uptime · DMI', columns: property,
      rows: [
        ['Nome host', hostname()], ['Distribuzione', info.os || type()], ['Kernel', release()],
        ['Architettura', fields.Architecture || arch()], ['Produttore', info.vendor || null],
        ['Modello', info.product || null], ['BIOS', info.bios || null], ['Avvio kernel · UTC', info.boot || null],
      ],
    }, {
      title: 'Processore', source: 'lscpu · /proc/loadavg', columns: property,
      rows: [
        ['Modello CPU', info.model || null], ['Socket', info.sockets || null], ['Core fisici', info.cores || null],
        ['CPU logiche', info.logical], ['Thread per core', fields['Thread(s) per core'] || null],
        ['Cache L3', fields['L3 cache'] || null], ['Quota CPU cgroup', cgroup.cores || 'Nessun limite rilevato'],
        ['Carico 1 · 5 · 15 min', load.join('   /   ') || null],
      ],
    }, {
      title: 'Risorse di sistema', source: '/proc/meminfo · df',
      columns: columns('Risorsa', ['Totale', 'bytes'], ['In uso', 'bytes'], ['Disponibile', 'bytes'], ['Utilizzo', 'percent']),
      rows: [
        ['RAM', memory?.total ?? null, memory?.used ?? null, memory?.available ?? null, sample.ram],
        ...mounts.slice(0, 8).map((v) => [v.mount, v.total, v.used, v.available, v.fill]),
      ],
    }],
  }
}

export async function ram(): Promise<Report> {
  const { sample, memory, cgroup } = await signals()
  if (!memory) throw new Error('Memoria non disponibile')
  const swap = memory.swapFree + memory.swapUsed
  const tables: DataTable[] = [{
    title: 'Dettaglio memoria', source: '/proc/meminfo',
    columns: columns('Voce', ['Dimensione', 'bytes'], 'Descrizione'),
    rows: [
      ['In uso', memory.used, 'Totale meno memoria disponibile'],
      ['Disponibile', memory.available, 'Stima del kernel per nuovi processi'],
      ['Libera', memory.free, 'Pagine inutilizzate'],
      ['Cache', memory.cache, 'Cache file e slab recuperabile, esclusa la memoria condivisa'],
      ['Buffer', memory.buffers, 'Buffer dei dispositivi a blocchi'],
      ['Condivisa', memory.shared, 'Memoria condivisa e tmpfs'],
      ['Swap in uso', memory.swapUsed, 'Pagine trasferite su disco'],
      ['Swap libera', memory.swapFree, 'Spazio di scambio residuo'],
    ],
  }]
  if (cgroup.used !== null) tables.push({
    title: 'Memoria del gruppo di controllo', source: 'cgroup v2',
    columns: columns('Ambito', ['In uso', 'bytes'], ['Limite', 'bytes'], ['Utilizzo', 'percent']),
    rows: [['cgroup corrente', cgroup.used, cgroup.limit, cgroup.limit ? percentage(cgroup.used, cgroup.limit) : null]],
    note: cgroup.limit ? undefined : 'Nessun limite di memoria impostato sul gruppo corrente.',
  })
  return {
    sample, memory, tables,
    metrics: [
      { label: 'RAM fisica', value: memory.total, format: 'bytes' },
      { label: 'In uso', value: memory.used, format: 'bytes', percent: sample.ram ?? undefined },
      { label: 'Disponibile', value: memory.available, format: 'bytes', tone: 'ok' },
      { label: 'Swap', value: memory.swapUsed, format: 'bytes', detail: swap ? 'Spazio utilizzato' : 'Non configurata', percent: swap ? percentage(memory.swapUsed, swap) : undefined },
    ],
  }
}

export async function network(): Promise<Report> {
  const [{ devices, sample }, sockets] = await Promise.all([signals(), command('ss', ['-H', '-lntu'])])
  const endpoints = lines(sockets).map((line) => line.split(/\s+/))
  const interfaces = await Promise.all(devices.map(async (d) => {
    const state = /^[\w.-]+$/.test(d.name) ? await read('/sys/class/net/' + d.name + '/operstate') : ''
    return [d.name, state || null, d.rxRate, d.txRate, d.rx, d.tx, d.rxPackets, d.txPackets, d.rxErrors + d.txErrors, d.rxDrops + d.txDrops]
  }))
  return {
    sample,
    metrics: [
      { label: 'Ricezione', value: sample.rx, format: 'rate', detail: 'RX · escluso loopback', tone: 'ok' },
      { label: 'Trasmissione', value: sample.tx, format: 'rate', detail: 'TX · escluso loopback', tone: 'info' },
      { label: 'Interfacce', value: devices.length, detail: 'Incluso loopback' },
      { label: 'Socket in ascolto', value: sockets === null ? null : endpoints.length, detail: 'TCP e UDP' },
    ],
    tables: [{
      title: 'Interfacce di rete', source: '/proc/net/dev',
      columns: columns('Interfaccia', ['Stato', 'status'], ['RX/s', 'rate'], ['TX/s', 'rate'], ['Ricevuti', 'bytes'],
        ['Inviati', 'bytes'], ['Pacchetti RX', 'number'], ['Pacchetti TX', 'number'], ['Errori', 'number'], ['Scarti', 'number']),
      rows: interfaces,
    }, {
      title: 'Porte in ascolto', source: 'ss -lntu',
      columns: columns('Protocollo', ['Stato', 'status'], ['Indirizzo locale', 'code'], 'Coda RX', 'Coda TX'),
      rows: endpoints.slice(0, 150).map(([proto, state, rx, tx, local]) => [proto.toUpperCase(), state, local, rx, tx]),
      empty: sockets === null ? 'ss non disponibile o accesso negato.' : 'Nessuna porta in ascolto.',
    }],
  }
}
