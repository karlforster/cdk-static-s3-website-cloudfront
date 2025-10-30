#!/usr/bin/env node

import * as cdk from 'aws-cdk-lib';
import { MyStaticSite } from '../lib/my-static-site';

const app = new cdk.App();
new MyStaticSite(app, 'MyStaticSiteStack', {
  domainName: 'example.com',
  siteSubDomain: 'www',
});
