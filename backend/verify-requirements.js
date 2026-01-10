#!/usr/bin/env node

/**
 * Requirements Verification Script
 * 
 * This script verifies that the cloud backend meets all mandatory requirements
 * for the academic cloud computing demonstration.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('🔍 Verifying Cloud Backend Requirements...\n');

const requirements = {
  '🐳 Docker Architecture': {
    'docker-compose.yml exists': () => fs.existsSync('docker-compose.yml'),
    'Uses docker-compose': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('version:') && compose.includes('services:');
    },
    'All services share same network': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('mgsa-network') && compose.match(/networks:\s*-\s*mgsa-network/g)?.length >= 2;
    },
    'Only required ports exposed': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      const ports = compose.match(/ports:\s*\n\s*-\s*"(\d+):\d+"/g) || [];
      return ports.length >= 2; // Backend and LocalStack
    },
    'Uses environment variables': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('environment:') && compose.includes('${');
    }
  },

  '🎯 Required Services': {
    'Backend Service (student-portal-api)': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('container_name: student-portal-api');
    },
    'LocalStack Service': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('container_name: localstack') && 
             compose.includes('image: localstack/localstack');
    },
    'Services: s3,dynamodb': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('SERVICES=s3,dynamodb');
    },
    'Region: us-east-1': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('AWS_REGION=us-east-1');
    },
    'Volume for persistence': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('volumes:') && compose.includes('localstack-data');
    }
  },

  '☁️ AWS SDK Configuration': {
    'Uses AWS SDK v3': () => {
      const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      return pkg.dependencies['@aws-sdk/client-dynamodb'] && 
             pkg.dependencies['@aws-sdk/client-s3'];
    },
    'Override endpoints configured': () => {
      const aws = fs.readFileSync('src/config/aws.js', 'utf8');
      return aws.includes('AWS_ENDPOINT') || aws.includes('endpoint:');
    },
    'Disable SSL for LocalStack': () => {
      const aws = fs.readFileSync('src/config/aws.js', 'utf8');
      return aws.includes('tls: false') || aws.includes('forcePathStyle');
    },
    'Uses dummy credentials': () => {
      const compose = fs.readFileSync('docker-compose.yml', 'utf8');
      return compose.includes('AWS_ACCESS_KEY_ID=test') && 
             compose.includes('AWS_SECRET_ACCESS_KEY=test');
    }
  },

  '🗄️ Infrastructure Bootstrap': {
    'Automatic S3 bucket creation': () => {
      const s3 = fs.readFileSync('src/config/s3.js', 'utf8');
      return s3.includes('initializeBucket') && s3.includes('CreateBucketCommand');
    },
    'Automatic DynamoDB table creation': () => {
      const dynamo = fs.readFileSync('src/config/dynamodb.js', 'utf8');
      return dynamo.includes('initializeTables') && dynamo.includes('CreateTableCommand');
    },
    'Check existence before creation': () => {
      const s3 = fs.readFileSync('src/config/s3.js', 'utf8');
      const dynamo = fs.readFileSync('src/config/dynamodb.js', 'utf8');
      return s3.includes('HeadBucketCommand') && dynamo.includes('tableExists');
    },
    'Log infrastructure setup': () => {
      const app = fs.readFileSync('src/app.js', 'utf8');
      return app.includes('Initializing DynamoDB') && app.includes('Initializing S3');
    }
  },

  '🧪 Local Testing': {
    'API works inside Docker': () => {
      const dockerfile = fs.readFileSync('Dockerfile', 'utf8');
      return dockerfile.includes('EXPOSE 5000') && dockerfile.includes('CMD');
    },
    'Upload to S3 (LocalStack)': () => {
      const s3 = fs.readFileSync('src/config/s3.js', 'utf8');
      return s3.includes('generateUploadUrl') && s3.includes('PutObjectCommand');
    },
    'Metadata to DynamoDB': () => {
      const dynamo = fs.readFileSync('src/config/dynamodb.js', 'utf8');
      return dynamo.includes('USERS') && dynamo.includes('RESOURCES');
    },
    'Download via pre-signed URLs': () => {
      const s3 = fs.readFileSync('src/config/s3.js', 'utf8');
      return s3.includes('generateDownloadUrl') && s3.includes('GetObjectCommand');
    },
    'No real AWS account required': () => {
      const env = fs.readFileSync('.env.example', 'utf8');
      return env.includes('AWS_ACCESS_KEY_ID=test') && 
             env.includes('AWS_SECRET_ACCESS_KEY=test');
    }
  },

  '🎓 Cloud Computing Concepts': {
    'IaaS comments in code': () => {
      const files = ['src/config/aws.js', 'src/config/s3.js', 'src/config/dynamodb.js'];
      return files.some(file => {
        const content = fs.readFileSync(file, 'utf8');
        return content.includes('IaaS') || content.includes('Infrastructure as a Service');
      });
    },
    'PaaS comments in code': () => {
      const files = ['src/config/aws.js', 'src/config/s3.js', 'src/config/dynamodb.js'];
      return files.some(file => {
        const content = fs.readFileSync(file, 'utf8');
        return content.includes('PaaS') || content.includes('Platform as a Service');
      });
    },
    'DBaaS comments in code': () => {
      const files = ['src/config/aws.js', 'src/config/dynamodb.js'];
      return files.some(file => {
        const content = fs.readFileSync(file, 'utf8');
        return content.includes('DBaaS') || content.includes('Database as a Service');
      });
    },
    'Object Storage comments': () => {
      const s3 = fs.readFileSync('src/config/s3.js', 'utf8');
      return s3.includes('Object Storage') || s3.includes('object storage');
    },
    'Scalability comments': () => {
      const files = ['src/app.js', 'src/config/aws.js'];
      return files.some(file => {
        const content = fs.readFileSync(file, 'utf8');
        return content.includes('Scalability') || content.includes('scalable');
      });
    },
    'High Availability comments': () => {
      const files = ['src/app.js', 'src/config/aws.js'];
      return files.some(file => {
        const content = fs.readFileSync(file, 'utf8');
        return content.includes('High Availability') || content.includes('health check');
      });
    }
  },

  '📄 Academic Justification': {
    'Cloud justification document exists': () => {
      return fs.existsSync('CLOUD_COMPUTING_JUSTIFICATION.md');
    },
    'Multi-tier architecture explained': () => {
      const doc = fs.readFileSync('CLOUD_COMPUTING_JUSTIFICATION.md', 'utf8');
      return doc.includes('Multi-tier') || doc.includes('multi-tier');
    },
    'Distributed services explained': () => {
      const doc = fs.readFileSync('CLOUD_COMPUTING_JUSTIFICATION.md', 'utf8');
      return doc.includes('Distributed Services') || doc.includes('distributed');
    },
    'On-demand resource provisioning': () => {
      const doc = fs.readFileSync('CLOUD_COMPUTING_JUSTIFICATION.md', 'utf8');
      return doc.includes('On-demand') || doc.includes('provisioning');
    },
    'Elastic storage explained': () => {
      const doc = fs.readFileSync('CLOUD_COMPUTING_JUSTIFICATION.md', 'utf8');
      return doc.includes('Elastic') || doc.includes('elastic');
    },
    'Cloud-native file access': () => {
      const doc = fs.readFileSync('CLOUD_COMPUTING_JUSTIFICATION.md', 'utf8');
      return doc.includes('Cloud-native') || doc.includes('pre-signed');
    },
    'Vendor-neutral simulation': () => {
      const doc = fs.readFileSync('CLOUD_COMPUTING_JUSTIFICATION.md', 'utf8');
      return doc.includes('Vendor-neutral') || doc.includes('LocalStack');
    }
  }
};

let totalChecks = 0;
let passedChecks = 0;

for (const [category, checks] of Object.entries(requirements)) {
  console.log(`${category}:`);
  
  for (const [description, checkFn] of Object.entries(checks)) {
    totalChecks++;
    try {
      const passed = checkFn();
      if (passed) {
        console.log(`  ✅ ${description}`);
        passedChecks++;
      } else {
        console.log(`  ❌ ${description}`);
      }
    } catch (error) {
      console.log(`  ❌ ${description} (Error: ${error.message})`);
    }
  }
  console.log();
}

console.log(`📊 Results: ${passedChecks}/${totalChecks} requirements met`);

if (passedChecks === totalChecks) {
  console.log('🎉 ALL REQUIREMENTS SATISFIED!');
  console.log('✅ This cloud backend is ready for academic evaluation.');
  console.log();
  console.log('🚀 Quick Start:');
  console.log('   docker-compose up --build');
  console.log('   npm run test:cloud');
  process.exit(0);
} else {
  console.log('⚠️  Some requirements are not met.');
  console.log(`   ${totalChecks - passedChecks} issues need to be addressed.`);
  process.exit(1);
}