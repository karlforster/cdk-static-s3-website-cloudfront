import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as route53 from 'aws-cdk-lib/aws-route53'
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';


interface staticSiteProps extends cdk.StackProps {
  domainName: string;
  siteSubDomain: string;
}

export class MyStaticSite extends cdk.Stack {
    constructor(scope: Construct, id: string, props: staticSiteProps) {
        super(scope, id, props);

        const { domainName, siteSubDomain } = props;
        const siteDomain = `${siteSubDomain}.${domainName}`;

        const siteBucket = new s3.Bucket(this, 'SiteBucket', {
            bucketName: siteDomain,
            websiteIndexDocument: 'index.html',
            publicReadAccess: false,
            removalPolicy: cdk.RemovalPolicy.DESTROY,
            autoDeleteObjects: true,
        });

    const zone = route53.HostedZone.fromLookup(this, 'Zone', { domainName });

    const originAccessIdentity = new cloudfront.OriginAccessIdentity(this, 'OAI')

    siteBucket.grantRead(originAccessIdentity);

    const certificate = new acm.Certificate(this, 'SiteCertificate', {
        domainName: siteDomain,
        validation: acm.CertificateValidation.fromDns(zone),
    });

    const distribution = new cloudfront.CloudFrontWebDistribution(this, 'SiteDistribution', {
        originConfigs: [
            {
                s3OriginSource: {
                    s3BucketSource: siteBucket,
                    originAccessIdentity
                },
                behaviors: [{ isDefaultBehavior: true }],
            },
        ],
    });
    
    new route53.ARecord(this, 'SiteAliasRecord', {
        zone,
        recordName: siteDomain,
        target: route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution)),
    });

    new s3deploy.BucketDeployment(this, 'DeployWithInvalidation', {
        sources: [s3deploy.Source.asset('./site-contents')],
        destinationBucket: siteBucket,
        distribution,
        distributionPaths: ['/*'],
    });

    new cdk.CfnOutput(this, 'SiteURL', { value: `https://${siteDomain}` });
    }
}

