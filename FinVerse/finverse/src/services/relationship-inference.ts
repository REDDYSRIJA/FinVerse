/**
 * Relationship Inference Engine
 * Automatically detects foreign key relationships between datasets
 * using the data dictionary and validates referential integrity.
 */

import { Injectable } from '@nitrostack/core';
import { DataLoaderService, LoadedDataset, DatasetSchema } from './data-loader.js';

export interface RelationshipEdge {
  sourceTable: string;
  sourceColumn: string;
  targetTable: string;
  targetColumn: string;
  cardinality: 'one-to-one' | 'one-to-many' | 'many-to-one';
  validated: boolean;
  orphanedRecords?: number;
}

export interface RelationshipGraph {
  edges: RelationshipEdge[];
  tables: Map<string, string[]>; // table -> [columns]
}

@Injectable({ deps: [DataLoaderService] })
export class RelationshipInferenceService {
  private relationshipGraph: RelationshipGraph = {
    edges: [],
    tables: new Map(),
  };

  constructor(private dataLoader: DataLoaderService) {}

  /**
   * Initialize: Infer all relationships from data dictionary and validate
   */
  async initialize(): Promise<void> {
    const datasets = this.dataLoader.getAllDatasets();

    // Build table map
    for (const [filename, dataset] of datasets) {
      const tableName = filename.replace('.csv', '').replace('.xlsx', '');
      const columns = dataset.schema.columns.map((c) => c.name);
      this.relationshipGraph.tables.set(tableName, columns);
    }

    // Infer relationships from data dictionary
    this.inferFromDataDictionary();

    // Validate referential integrity
    await this.validateReferentialIntegrity();
  }

  /**
   * Infer relationships from data dictionary notes
   */
  private inferFromDataDictionary(): void {
    const datasets = this.dataLoader.getAllDatasets();

    for (const [filename, dataset] of datasets) {
      const sourceTable = filename.replace('.csv', '').replace('.xlsx', '');

      for (const col of dataset.schema.columns) {
        // Parse foreign key notes: "Foreign key → users.csv"
        const fkMatch = col.notes.match(/Foreign key → (\w+)\.csv/);
        if (fkMatch) {
          const targetTable = fkMatch[1];
          const targetDataset = this.dataLoader.getDataset(`${targetTable}.csv`);

          if (targetDataset) {
            const targetColumn = targetDataset.schema.primaryKey || 'id';

            const edge: RelationshipEdge = {
              sourceTable,
              sourceColumn: col.name,
              targetTable,
              targetColumn,
              cardinality: this.inferCardinality(sourceTable, col.name, targetTable),
              validated: false,
            };

            this.relationshipGraph.edges.push(edge);
          }
        }
      }
    }
  }

  /**
   * Infer cardinality based on column naming and data patterns
   */
  private inferCardinality(
    sourceTable: string,
    sourceColumn: string,
    targetTable: string
  ): 'one-to-one' | 'one-to-many' | 'many-to-one' {
    // Default: many-to-one (most common in transaction systems)
    // transactions.user_id -> users.user_id = many-to-one
    // users.user_id -> transactions.user_id = one-to-many
    if (sourceTable === 'transactions' && targetTable === 'users') {
      return 'many-to-one';
    }
    if (sourceTable === 'users' && targetTable === 'transactions') {
      return 'one-to-many';
    }
    if (sourceTable === 'transactions' && targetTable === 'merchants') {
      return 'many-to-one';
    }
    if (sourceTable === 'merchants' && targetTable === 'transactions') {
      return 'one-to-many';
    }
    return 'many-to-one';
  }

  /**
   * Validate referential integrity for all edges
   */
  private async validateReferentialIntegrity(): Promise<void> {
    for (const edge of this.relationshipGraph.edges) {
      const sourceDataset = this.dataLoader.getDataset(`${edge.sourceTable}.csv`);
      const targetDataset = this.dataLoader.getDataset(`${edge.targetTable}.csv`);

      if (!sourceDataset || !targetDataset) continue;

      let orphanedCount = 0;

      for (const sourceRecord of sourceDataset.data) {
        const fkValue = sourceRecord[edge.sourceColumn];

        // Skip null/undefined foreign keys
        if (fkValue === null || fkValue === undefined || fkValue === '') {
          continue;
        }

        // Check if target record exists
        const targetRecord = targetDataset.index?.get(String(fkValue));
        if (!targetRecord) {
          orphanedCount++;
        }
      }

      edge.validated = true;
      edge.orphanedRecords = orphanedCount;
    }
  }

  /**
   * Get all inferred relationships
   */
  getRelationships(): RelationshipEdge[] {
    return this.relationshipGraph.edges;
  }

  /**
   * Get relationships for a specific table
   */
  getRelationshipsForTable(tableName: string): RelationshipEdge[] {
    return this.relationshipGraph.edges.filter(
      (e) => e.sourceTable === tableName || e.targetTable === tableName
    );
  }

  /**
   * Get the join path between two tables
   */
  getJoinPath(sourceTable: string, targetTable: string): RelationshipEdge[] {
    // Simple BFS to find join path
    const visited = new Set<string>();
    const queue: { table: string; path: RelationshipEdge[] }[] = [
      { table: sourceTable, path: [] },
    ];

    while (queue.length > 0) {
      const { table, path } = queue.shift()!;

      if (table === targetTable) {
        return path;
      }

      if (visited.has(table)) continue;
      visited.add(table);

      for (const edge of this.relationshipGraph.edges) {
        if (edge.sourceTable === table && !visited.has(edge.targetTable)) {
          queue.push({ table: edge.targetTable, path: [...path, edge] });
        } else if (edge.targetTable === table && !visited.has(edge.sourceTable)) {
          queue.push({ table: edge.sourceTable, path: [...path, edge] });
        }
      }
    }

    return [];
  }

  /**
   * Get summary of relationship validation
   */
  getValidationSummary(): {
    totalEdges: number;
    validatedEdges: number;
    totalOrphanedRecords: number;
  } {
    const totalOrphanedRecords = this.relationshipGraph.edges.reduce(
      (sum, e) => sum + (e.orphanedRecords || 0),
      0
    );

    return {
      totalEdges: this.relationshipGraph.edges.length,
      validatedEdges: this.relationshipGraph.edges.filter((e) => e.validated).length,
      totalOrphanedRecords,
    };
  }
}
