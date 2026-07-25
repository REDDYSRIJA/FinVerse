/**
 * Data Pipeline Module
 * Orchestrates the complete ETL pipeline: data loading, validation, joins,
 * feature engineering, and ML model training.
 */

import { Module } from '@nitrostack/core';
import { DataLoaderService } from '../../services/data-loader.js';
import { RelationshipInferenceService } from '../../services/relationship-inference.js';
import { ETLTransformerService } from '../../services/etl-transformer.js';
import { FeatureEngineService } from '../../services/feature-engine.js';
import { MLModelsService } from '../../services/ml-models.js';
import { AccountAggregatorSimService } from '../../services/account-aggregator-sim.js';
import { DataPipelineController } from './data-pipeline.controller.js';

@Module({
  name: 'data-pipeline',
  description: 'Orchestrates the complete ETL pipeline, feature engineering, and ML model predictions.',
  providers: [
    DataLoaderService,
    RelationshipInferenceService,
    ETLTransformerService,
    FeatureEngineService,
    MLModelsService,
    AccountAggregatorSimService,
  ],
  controllers: [DataPipelineController],
})
export class DataPipelineModule {}
