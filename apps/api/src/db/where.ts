import type { SqlParam } from './connection.js';

export interface WhereBuilder {
  add: (clause: string, ...values: SqlParam[]) => void;
  /** Các điều kiện nối bằng AND ('1 = 1' nếu rỗng) */
  conditions: () => string;
  params: SqlParam[];
}

/** Ghép điều kiện WHERE động, giá trị luôn đi qua tham số `?` */
export function createWhere(): WhereBuilder {
  const clauses: string[] = [];
  const params: SqlParam[] = [];
  return {
    add(clause, ...values) {
      clauses.push(clause);
      params.push(...values);
    },
    conditions: () => (clauses.length ? clauses.join(' AND ') : '1 = 1'),
    params,
  };
}
