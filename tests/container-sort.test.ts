import { expect, test } from 'bun:test'
import type { ContainerList, ContainerStats } from '../src/shared/containers'
import type { ContainerSortColumn } from '../src/frontend/containers/types'
import { sortContainers } from '../src/frontend/containers/sort'

function fixture(samples: Partial<ContainerStats>[]): ContainerList {
  return {
    containers: samples.map((_, index) => ({
      ID: String(index), Names: `container${index}`, Image: 'image', State: 'running', Status: 'Up', Ports: '',
    })),
    stats: samples.map((sample, index) => ({
      ID: String(index), CPUPerc: '--', MemUsage: '--', MemPerc: '--', NetIO: '--', BlockIO: '--', PIDs: '--', ...sample,
    })),
  }
}
function ids(list: ContainerList, column: ContainerSortColumn, descending = false) {
  return sortContainers(list, { column, descending }).map((row) => row.ID)
}

test('CPU e PID sono numerici; i campioni mancanti restano in fondo in entrambe le direzioni', () => {
  const list = fixture([{ CPUPerc: '10.5%', PIDs: '100' }, { CPUPerc: '2.0%', PIDs: '9' }, {}])
  expect(ids(list, 'cpu')).toEqual(['1', '0', '2'])
  expect(ids(list, 'cpu', true)).toEqual(['0', '1', '2'])
  expect(ids(list, 'pids')).toEqual(['1', '0', '2'])
  list.stats.pop()
  expect(ids(list, 'pids', true)).toEqual(['0', '1', '2'])
})

test('memoria confronta i byte utilizzati e distingue unità decimali e binarie', () => {
  const list = fixture([
    { MemUsage: '900MiB / 4GiB' }, { MemUsage: '1GiB / 2GiB' },
    { MemUsage: '1GB / 8GB' }, { MemUsage: '512 KiB / 1 GiB' }, {},
  ])
  expect(ids(list, 'memory')).toEqual(['3', '0', '2', '1', '4'])
  expect(ids(list, 'memory', true)).toEqual(['1', '2', '0', '3', '4'])
})

test('rete e disco ordinano per I/O totale, convertendo le unità dei due contatori', () => {
  const list = fixture([
    { NetIO: '1MB / 2kB', BlockIO: '1GiB / 0B' },
    { NetIO: '900kB / 900kB', BlockIO: '500MiB / 600MiB' },
    { NetIO: '0B / 0B', BlockIO: '0B / 0B' }, {},
  ])
  expect(ids(list, 'network')).toEqual(['2', '0', '1', '3'])
  expect(ids(list, 'disk', true)).toEqual(['1', '0', '2', '3'])
})

test('ordinamento testuale naturale, parità deterministiche e dati originali preservati', () => {
  const list = fixture([{}, {}, {}])
  list.containers[0].Names = 'container10'
  list.containers[1].Names = 'container2'
  list.containers[2].Names = 'container1'
  expect(ids(list, 'name')).toEqual(['2', '1', '0'])
  expect(ids(list, 'name', true)).toEqual(['0', '1', '2'])
  expect(ids(list, 'image', true)).toEqual(['2', '1', '0'])
  expect(list.containers.map((row) => row.ID)).toEqual(['0', '1', '2'])
  list.containers.reverse()
  expect(ids(list, 'image', true)).toEqual(['2', '1', '0'])
  expect(ids({ containers: [], stats: [] }, 'name')).toEqual([])
})
